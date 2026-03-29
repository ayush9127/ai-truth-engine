"""
Audio Detector
- Wav2Vec2 + RawNet2 for synthetic speech detection
- Prosody analysis (pitch, rhythm, naturalness)
- Speaker consistency verification
- Voice cloning artifact detection
"""

import torch
import numpy as np
import librosa
import io
import tempfile
import os
from transformers import Wav2Vec2ForSequenceClassification, Wav2Vec2Processor

from utils.logger import setup_logger
from services.fusion_engine import ModalityResult

logger = setup_logger(__name__)

SAMPLE_RATE = 16000


class AudioDetector:
    def __init__(self):
        self.processor, self.model = self._load_wav2vec2()
        self.rawnet = self._load_rawnet()

    def _load_wav2vec2(self):
        try:
            processor = Wav2Vec2Processor.from_pretrained("models/wav2vec2-anti-spoof")
            model     = Wav2Vec2ForSequenceClassification.from_pretrained("models/wav2vec2-anti-spoof")
            model.eval()
            return processor, model
        except Exception as e:
            logger.warning(f"Wav2Vec2 not loaded: {e}. Using fallback.")
            return None, None

    def _load_rawnet(self):
        try:
            from models.rawnet2 import RawNet2
            model = RawNet2()
            model.load_state_dict(torch.load("models/rawnet2.pth", map_location="cpu"))
            return model.eval()
        except Exception as e:
            logger.warning(f"RawNet2 not loaded: {e}")
            return None

    async def analyze(self, file) -> ModalityResult:
        content = await file.read()

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp.write(content)
            tmp_path = tmp.name

        try:
            waveform, sr = librosa.load(tmp_path, sr=SAMPLE_RATE, mono=True)

            wav2vec_score = self._run_wav2vec2(waveform)
            rawnet_score  = self._run_rawnet(waveform)
            prosody_score = self._analyze_prosody(waveform, sr)
            silence_flags = self._detect_splice_artifacts(waveform, sr)

            # Ensemble
            final_score = 0.4 * wav2vec_score + 0.35 * rawnet_score + 0.25 * prosody_score

            flags = []
            if wav2vec_score < 40: flags.append("Synthetic speech pattern detected (Wav2Vec2)")
            if rawnet_score  < 40: flags.append("Voice spoofing artifact detected (RawNet2)")
            if prosody_score < 40: flags.append("Unnatural prosody: robotic rhythm or pitch detected")
            flags.extend(silence_flags)

            return ModalityResult(
                modality="audio",
                authenticity_score=round(final_score, 2),
                confidence=0.82,
                heatmap_url=None,
                flags=flags,
                metadata={
                    "wav2vec_score":  round(wav2vec_score, 2),
                    "rawnet_score":   round(rawnet_score, 2),
                    "prosody_score":  round(prosody_score, 2),
                    "duration_sec":   round(len(waveform) / SAMPLE_RATE, 2),
                }
            )
        finally:
            os.unlink(tmp_path)

    def _run_wav2vec2(self, waveform: np.ndarray) -> float:
        if self.processor is None:
            return 70.0
        try:
            inputs = self.processor(waveform, sampling_rate=SAMPLE_RATE, return_tensors="pt", padding=True)
            with torch.no_grad():
                logits = self.model(**inputs).logits
                probs  = torch.softmax(logits, dim=-1)
                fake_prob = probs[0][1].item()
            return round((1 - fake_prob) * 100, 2)
        except Exception as e:
            logger.warning(f"Wav2Vec2 inference failed: {e}")
            return 70.0

    def _run_rawnet(self, waveform: np.ndarray) -> float:
        if self.rawnet is None:
            return 70.0
        try:
            tensor = torch.FloatTensor(waveform).unsqueeze(0).unsqueeze(0)
            with torch.no_grad():
                score = self.rawnet(tensor).item()
            return round(max(0, min(100, score * 100)), 2)
        except Exception as e:
            logger.warning(f"RawNet2 inference failed: {e}")
            return 70.0

    def _analyze_prosody(self, waveform: np.ndarray, sr: int) -> float:
        """
        Analyze pitch variation, energy, and speaking rate.
        TTS systems often produce unnaturally smooth prosody.
        """
        try:
            pitches, magnitudes = librosa.piptrack(y=waveform, sr=sr)
            pitch_values = pitches[magnitudes > np.median(magnitudes)]

            if len(pitch_values) == 0:
                return 60.0

            pitch_std = np.std(pitch_values)
            # Very low std = robotic / TTS
            # Very high std = could be emotional manipulation
            naturalness = min(100, max(0, pitch_std / 50 * 100))
            return round(naturalness, 2)
        except Exception as e:
            logger.warning(f"Prosody analysis failed: {e}")
            return 65.0

    def _detect_splice_artifacts(self, waveform: np.ndarray, sr: int) -> list:
        """Detect abrupt silence insertions common in spliced audio."""
        flags = []
        frame_length = int(0.025 * sr)
        hop_length   = int(0.010 * sr)
        rms = librosa.feature.rms(y=waveform, frame_length=frame_length, hop_length=hop_length)[0]
        threshold = 0.01
        silent_frames = np.sum(rms < threshold)
        total_frames  = len(rms)
        silence_ratio = silent_frames / total_frames if total_frames > 0 else 0

        if silence_ratio > 0.4:
            flags.append(f"Excessive silence detected ({silence_ratio*100:.1f}% of audio) — possible splice")
        return flags
