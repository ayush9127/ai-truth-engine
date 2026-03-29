"""
WebSocket Live Detection Handler
- Accepts live video/audio frames over WebSocket
- Runs sliding-window analysis every 0.5s
- Streams authenticity scores back to client in real-time
"""

import asyncio
import base64
import json
import numpy as np
import cv2
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from collections import deque
from typing import Deque

from services.image_detector import ImageDetector, TRANSFORM
from utils.logger import setup_logger

logger = setup_logger(__name__)
websocket_router = APIRouter()

WINDOW_SIZE   = 10   # frames in sliding window
FRAME_SKIP    = 3    # analyze every 3rd frame for performance
SCORE_SMOOTH  = 0.7  # EMA smoothing factor


class LiveDetectionSession:
    def __init__(self, session_id: str):
        self.session_id    = session_id
        self.frame_count   = 0
        self.score_window: Deque[float] = deque(maxlen=WINDOW_SIZE)
        self.smoothed_score = 75.0
        self.detector = ImageDetector()

    async def process_frame(self, frame_b64: str) -> dict:
        """
        Decode a base64 frame, run detection, return score.
        """
        self.frame_count += 1

        if self.frame_count % FRAME_SKIP != 0:
            return {
                "type":  "score",
                "score": self.smoothed_score,
                "risk":  self._risk_label(self.smoothed_score),
                "frame": self.frame_count,
            }

        try:
            # Decode base64 → OpenCV frame
            img_bytes = base64.b64decode(frame_b64)
            nparr     = np.frombuffer(img_bytes, np.uint8)
            frame     = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if frame is None:
                raise ValueError("Invalid frame data")

            from PIL import Image
            rgb    = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            pil    = Image.fromarray(rgb)
            tensor = TRANSFORM(pil).unsqueeze(0).to(self.detector.device)

            import torch
            with torch.no_grad():
                logits = self.detector.model(tensor)
                probs  = torch.softmax(logits, dim=1)
                fake_prob = probs[0][1].item()

            raw_score = (1 - fake_prob) * 100
            self.score_window.append(raw_score)

            # EMA smoothing to prevent jitter
            self.smoothed_score = (
                SCORE_SMOOTH * self.smoothed_score
                + (1 - SCORE_SMOOTH) * raw_score
            )

            return {
                "type":         "score",
                "score":        round(self.smoothed_score, 2),
                "raw_score":    round(raw_score, 2),
                "risk":         self._risk_label(self.smoothed_score),
                "frame":        self.frame_count,
                "window_avg":   round(np.mean(self.score_window), 2) if self.score_window else 75.0,
                "alert":        self.smoothed_score < 35,
            }

        except Exception as e:
            logger.error(f"Frame processing error in session {self.session_id}: {e}")
            return {"type": "error", "message": str(e)}

    def _risk_label(self, score: float) -> str:
        if score >= 75: return "LOW"
        if score >= 45: return "MEDIUM"
        return "HIGH"


active_sessions: dict[str, LiveDetectionSession] = {}


@websocket_router.websocket("/live/{session_id}")
async def live_detection_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()
    session = LiveDetectionSession(session_id)
    active_sessions[session_id] = session

    logger.info(f"Live detection session started: {session_id}")
    await websocket.send_json({"type": "connected", "session_id": session_id})

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message.get("type") == "frame":
                result = await session.process_frame(message["data"])
                await websocket.send_json(result)

            elif message.get("type") == "ping":
                await websocket.send_json({"type": "pong"})

            elif message.get("type") == "end":
                await websocket.send_json({"type": "session_ended", "total_frames": session.frame_count})
                break

    except WebSocketDisconnect:
        logger.info(f"Session disconnected: {session_id}")
    finally:
        active_sessions.pop(session_id, None)
