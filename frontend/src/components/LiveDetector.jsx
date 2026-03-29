// LiveDetector — Real-time deepfake detection via WebSocket
// Captures webcam feed, sends frames to backend, displays live score

import React, { useEffect, useRef, useState, useCallback } from "react";

const WS_BASE = process.env.REACT_APP_WS_BASE || "ws://localhost:8000/ws";
const CAPTURE_INTERVAL_MS = 500;  // send a frame every 500ms

export default function LiveDetector() {
  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);
  const wsRef       = useRef(null);
  const intervalRef = useRef(null);

  const [isRunning,    setIsRunning]    = useState(false);
  const [score,        setScore]        = useState(null);
  const [risk,         setRisk]         = useState(null);
  const [windowAvg,    setWindowAvg]    = useState(null);
  const [frameCount,   setFrameCount]   = useState(0);
  const [alert,        setAlert]        = useState(false);
  const [scoreHistory, setScoreHistory] = useState([]);
  const [error,        setError]        = useState(null);
  const [sessionId]    = useState(() => crypto.randomUUID());

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e) {
      setError("Camera access denied. Please allow camera permissions.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    const stream = videoRef.current?.srcObject;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const captureFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video || !wsRef.current) return;

    canvas.width  = 320;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, 320, 240);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
    const base64  = dataUrl.split(",")[1];

    if (wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "frame", data: base64 }));
    }
  }, []);

  const startDetection = useCallback(async () => {
    setError(null);
    await startCamera();

    const ws = new WebSocket(`${WS_BASE}/live/${sessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsRunning(true);
      intervalRef.current = setInterval(captureFrame, CAPTURE_INTERVAL_MS);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "score") {
        setScore(data.score);
        setRisk(data.risk);
        setWindowAvg(data.window_avg);
        setFrameCount(data.frame);
        setAlert(data.alert || false);
        setScoreHistory((h) => [...h.slice(-59), data.score]);
      }
    };

    ws.onerror  = () => setError("WebSocket connection failed.");
    ws.onclose  = () => setIsRunning(false);
  }, [sessionId, startCamera, captureFrame]);

  const stopDetection = useCallback(() => {
    clearInterval(intervalRef.current);
    wsRef.current?.send(JSON.stringify({ type: "end" }));
    wsRef.current?.close();
    stopCamera();
    setIsRunning(false);
  }, [stopCamera]);

  useEffect(() => () => stopDetection(), [stopDetection]);

  const riskColors = {
    LOW:    "text-green-400",
    MEDIUM: "text-yellow-400",
    HIGH:   "text-red-400",
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Camera Feed */}
      <div className="space-y-4">
        <div className="relative bg-gray-900 rounded-xl overflow-hidden aspect-video">
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
          <canvas ref={canvasRef} className="hidden" />
          {!isRunning && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80">
              <p className="text-gray-400 text-sm">Camera inactive</p>
            </div>
          )}
          {alert && (
            <div className="absolute top-3 right-3 bg-red-600 text-white text-xs px-3 py-1.5 rounded-full animate-pulse font-semibold">
              🚨 DEEPFAKE ALERT
            </div>
          )}
        </div>

        {error && <p className="text-red-400 text-sm bg-red-900/20 p-3 rounded-lg">{error}</p>}

        <button
          onClick={isRunning ? stopDetection : startDetection}
          className={`w-full py-3 rounded-xl font-semibold transition-colors
            ${isRunning
              ? "bg-red-600 hover:bg-red-700 text-white"
              : "bg-blue-600 hover:bg-blue-700 text-white"}`}
        >
          {isRunning ? "⏹ Stop Detection" : "▶ Start Live Detection"}
        </button>
      </div>

      {/* Live Score Panel */}
      <div className="space-y-4">
        {/* Main Score */}
        <div className="bg-gray-900 rounded-xl p-6 text-center">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Live Authenticity Score</p>
          <p className={`text-6xl font-bold ${riskColors[risk] || "text-gray-400"}`}>
            {score !== null ? Math.round(score) : "--"}
          </p>
          <p className="text-sm text-gray-500 mt-1">/ 100</p>
          {risk && (
            <div className={`inline-block mt-3 px-4 py-1 rounded-full text-xs font-semibold ${riskColors[risk]} bg-gray-800`}>
              {risk} RISK
            </div>
          )}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "10-Frame Avg", value: windowAvg !== null ? Math.round(windowAvg) : "--" },
            { label: "Frames Analyzed", value: frameCount },
            { label: "Sample Rate", value: "2 fps" },
          ].map(({ label, value }) => (
            <div key={label} className="bg-gray-900 rounded-lg p-3 text-center">
              <p className="text-lg font-bold text-white">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Score Timeline Chart */}
        <div className="bg-gray-900 rounded-xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Score Timeline (last 60 frames)</p>
          <div className="flex items-end gap-0.5 h-16">
            {Array.from({ length: 60 }).map((_, i) => {
              const s    = scoreHistory[i] ?? null;
              const pct  = s !== null ? s : 0;
              const color = pct >= 75 ? "bg-green-500" : pct >= 45 ? "bg-yellow-500" : "bg-red-500";
              return (
                <div key={i} className="flex-1 flex items-end">
                  <div
                    className={`w-full rounded-sm transition-all ${s !== null ? color : "bg-gray-800"}`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-xs text-gray-600 mt-1">
            <span>-30s</span><span>Now</span>
          </div>
        </div>
      </div>
    </div>
  );
}
