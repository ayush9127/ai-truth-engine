import React, { useEffect, useRef, useState, useCallback } from "react";

const WS_BASE = process.env.REACT_APP_WS_BASE || "ws://localhost:8000/ws";
const CAPTURE_MS = 500;

const RISK_STYLE = {
  LOW:    { color: "text-green-400",  bg: "bg-green-500",  glow: "shadow-green-500/40"  },
  MEDIUM: { color: "text-yellow-400", bg: "bg-yellow-500", glow: "shadow-yellow-500/40" },
  HIGH:   { color: "text-red-400",    bg: "bg-red-500",    glow: "shadow-red-500/40"    },
};

export default function LivePage() {
  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);
  const wsRef       = useRef(null);
  const timerRef    = useRef(null);

  const [running,  setRunning]  = useState(false);
  const [score,    setScore]    = useState(null);
  const [risk,     setRisk]     = useState(null);
  const [history,  setHistory]  = useState(Array(80).fill(null));
  const [frames,   setFrames]   = useState(0);
  const [alert,    setAlert]    = useState(false);
  const [err,      setErr]      = useState(null);
  const [mode,     setMode]     = useState("webcam"); // "webcam" | "demo"
  const [demoRunning, setDemoRunning] = useState(false);
  const demoRef = useRef(null);

  // Demo mode — simulate scores without needing a backend
  const startDemo = () => {
    setDemoRunning(true);
    setRunning(true);
    let t = 0;
    demoRef.current = setInterval(() => {
      t++;
      // Simulate a suspicious spike at t=20–30
      const base = 72;
      const spike = (t > 20 && t < 30) ? -40 : 0;
      const noise = (Math.random() - 0.5) * 10;
      const s = Math.max(5, Math.min(98, base + spike + noise));
      const r = s >= 75 ? "LOW" : s >= 45 ? "MEDIUM" : "HIGH";
      setScore(Math.round(s));
      setRisk(r);
      setAlert(s < 35);
      setFrames(f => f + 1);
      setHistory(h => [...h.slice(1), Math.round(s)]);
    }, 500);
  };

  const stopDemo = () => {
    clearInterval(demoRef.current);
    setDemoRunning(false);
    setRunning(false);
    setScore(null);
    setRisk(null);
    setHistory(Array(80).fill(null));
    setFrames(0);
    setAlert(false);
  };

  const startWebcam = useCallback(async () => {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    } catch {
      setErr("Camera access denied. Try Demo Mode instead.");
      return;
    }

    const sid = crypto.randomUUID();
    const ws  = new WebSocket(`${WS_BASE}/live/${sid}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setRunning(true);
      timerRef.current = setInterval(() => {
        const canvas = canvasRef.current;
        const video  = videoRef.current;
        if (!canvas || !video) return;
        canvas.width = 320; canvas.height = 240;
        canvas.getContext("2d").drawImage(video, 0, 0, 320, 240);
        const b64 = canvas.toDataURL("image/jpeg", 0.7).split(",")[1];
        if (ws.readyState === WebSocket.OPEN)
          ws.send(JSON.stringify({ type: "frame", data: b64 }));
      }, CAPTURE_MS);
    };

    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.type === "score") {
        setScore(d.score);
        setRisk(d.risk);
        setAlert(d.alert || false);
        setFrames(d.frame);
        setHistory(h => [...h.slice(1), d.score]);
      }
    };

    ws.onerror = () => setErr("WebSocket failed. Try Demo Mode.");
    ws.onclose = () => setRunning(false);
  }, []);

  const stopWebcam = useCallback(() => {
    clearInterval(timerRef.current);
    wsRef.current?.close();
    videoRef.current?.srcObject?.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setRunning(false);
    setScore(null); setRisk(null); setHistory(Array(80).fill(null)); setFrames(0); setAlert(false);
  }, []);

  useEffect(() => () => { stopWebcam(); stopDemo(); }, []);

  const rs = RISK_STYLE[risk] || RISK_STYLE.LOW;

  return (
    <div className="pt-20 min-h-screen">
      <div className="border-b border-white/5 bg-white/2">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">🔴 Live Detection Feed</h1>
            <p className="text-gray-500 text-sm mt-0.5">Real-time deepfake analysis — 2 fps, sub-second latency</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setMode("webcam")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                ${mode === "webcam" ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30" : "text-gray-500 hover:text-white"}`}>
              📷 Webcam
            </button>
            <button onClick={() => setMode("demo")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                ${mode === "demo" ? "bg-purple-500/15 text-purple-400 border border-purple-500/30" : "text-gray-500 hover:text-white"}`}>
              🎭 Demo Mode
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Camera / Demo panel */}
        <div className="space-y-4">
          <div className="relative bg-black rounded-2xl overflow-hidden aspect-video border border-white/8">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            <canvas ref={canvasRef} className="hidden" />

            {/* Demo mode placeholder */}
            {mode === "demo" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 to-black">
                <div className="text-5xl mb-4">{demoRunning ? "🎭" : "🎬"}</div>
                <p className="text-gray-400 text-sm">
                  {demoRunning ? "Simulating live deepfake scenario..." : "Demo mode — no camera needed"}
                </p>
              </div>
            )}

            {/* Overlay: not running */}
            {!running && mode === "webcam" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                <p className="text-gray-400 text-sm">Camera inactive</p>
              </div>
            )}

            {/* ALERT banner */}
            {alert && (
              <div className="absolute top-3 left-3 right-3 flex items-center gap-2 bg-red-600/90 backdrop-blur-sm text-white text-sm font-bold px-4 py-2 rounded-lg animate-pulse">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                🚨 DEEPFAKE DETECTED — HIGH RISK
              </div>
            )}

            {/* Live score overlay */}
            {score !== null && (
              <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 text-right">
                <p className="text-2xl font-black" style={{ color: risk === "HIGH" ? "#f87171" : risk === "MEDIUM" ? "#fbbf24" : "#34d399" }}>
                  {score}
                </p>
                <p className="text-xs text-gray-400">authenticity</p>
              </div>
            )}
          </div>

          {err && <p className="text-red-400 text-sm bg-red-900/20 border border-red-800/30 p-3 rounded-lg">{err}</p>}

          {mode === "webcam" ? (
            <button onClick={running ? stopWebcam : startWebcam}
              className={`w-full py-3 rounded-xl font-bold transition-all duration-200
                ${running ? "bg-red-600 hover:bg-red-700 text-white" : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/20"}`}>
              {running ? "⏹ Stop Detection" : "▶ Start Webcam Detection"}
            </button>
          ) : (
            <button onClick={demoRunning ? stopDemo : startDemo}
              className={`w-full py-3 rounded-xl font-bold transition-all duration-200
                ${demoRunning ? "bg-red-600 hover:bg-red-700 text-white" : "bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-400 hover:to-pink-500 text-white shadow-lg shadow-purple-500/20"}`}>
              {demoRunning ? "⏹ Stop Demo" : "▶ Run Demo Simulation"}
            </button>
          )}
        </div>

        {/* Score panel */}
        <div className="space-y-4">
          {/* Big score */}
          <div className="bg-white/3 border border-white/8 rounded-2xl p-8 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-4 font-mono">Live Authenticity Score</p>
            <div className={`text-8xl font-black mb-2 transition-colors duration-300 ${score !== null ? rs.color : "text-white/10"}`}>
              {score ?? "--"}
            </div>
            <p className="text-gray-600 text-sm mb-4">/ 100</p>
            {risk && (
              <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold ${rs.color} bg-white/5 border border-white/10 shadow-lg ${rs.glow}`}>
                <span className={`w-2 h-2 rounded-full ${rs.bg} animate-pulse`} />
                {risk} RISK
              </div>
            )}
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/3 border border-white/8 rounded-xl p-4 text-center">
              <p className="text-2xl font-black text-white">{frames}</p>
              <p className="text-xs text-gray-500 mt-1">Frames Analyzed</p>
            </div>
            <div className="bg-white/3 border border-white/8 rounded-xl p-4 text-center">
              <p className="text-2xl font-black text-white">2 fps</p>
              <p className="text-xs text-gray-500 mt-1">Sample Rate</p>
            </div>
          </div>

          {/* Pulse graph */}
          <div className="bg-white/3 border border-white/8 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs text-gray-500 uppercase tracking-widest font-mono">Authenticity Pulse</p>
              <div className="flex items-center gap-3 text-xs text-gray-600">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" />Safe</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500" />Suspicious</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Fake</span>
              </div>
            </div>

            {/* Bar graph */}
            <div className="flex items-end gap-px h-24 w-full">
              {history.map((s, i) => {
                const h   = s !== null ? s : 0;
                const col = s === null ? "bg-white/5" : s >= 75 ? "bg-green-500" : s >= 45 ? "bg-yellow-500" : "bg-red-500";
                return (
                  <div key={i} className="flex-1 flex items-end">
                    <div className={`w-full rounded-sm transition-all duration-200 ${col}`}
                      style={{ height: `${h}%`, minHeight: s !== null ? "2px" : "0" }} />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between text-xs text-gray-700 mt-2 font-mono">
              <span>-40s</span><span>Now</span>
            </div>

            {/* Threshold lines annotation */}
            <div className="mt-2 flex gap-4 text-xs text-gray-600">
              <span>Threshold: &gt;75 = Safe · 45–74 = Suspicious · &lt;45 = Fake</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
