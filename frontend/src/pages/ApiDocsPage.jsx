import React, { useState } from "react";

const ENDPOINTS = [
  {
    method: "POST", path: "/api/v1/analyze/multimodal", tag: "Core",
    desc: "Analyze any combination of modalities in a single request. Returns fused authenticity score.",
    body: `# Form-data fields (all optional, at least one required)
image:    File   # .jpg, .png, .gif
video:    File   # .mp4, .mov, .avi
audio:    File   # .mp3, .wav
text:     String # Any text content
document: File   # .pdf, .docx`,
    response: `{
  "session_id": "uuid",
  "authenticity_score": 34.2,
  "risk_level": "HIGH",
  "explanation": {
    "type": "template",
    "summary": "Content analyzed across 2 modalities.",
    "reasoning_steps": ["..."],
    "verdict": "Content is highly likely manipulated.",
    "recommended_actions": ["..."]
  },
  "modality_breakdown": [
    { "modality": "image", "authenticity_score": 28.5,
      "confidence": 0.91, "flags": ["GAN fingerprint detected"], "heatmap_url": "/static/..." }
  ],
  "summary_flags": ["[IMAGE] GAN spectral fingerprint detected"]
}`,
  },
  {
    method: "POST", path: "/api/v1/analyze/image", tag: "Modalities",
    desc: "Analyze a single image for deepfake manipulation, GAN fingerprints, and EXIF tampering.",
    body: `image: File  # .jpg, .png (required)`,
    response: `{
  "modality": "image",
  "authenticity_score": 22.1,
  "confidence": 0.89,
  "flags": ["GAN spectral fingerprint detected", "Software: Midjourney in EXIF"],
  "metadata": { "gan_score": 18.4, "fake_prob": 0.82 }
}`,
  },
  {
    method: "POST", path: "/api/v1/analyze/video", tag: "Modalities",
    desc: "Frame-level deepfake detection with lip-sync mismatch analysis and temporal scoring.",
    body: `video: File  # .mp4, .mov (required)`,
    response: `{
  "modality": "video",
  "authenticity_score": 41.0,
  "confidence": 0.85,
  "flags": ["Suspicious frames at: 2.4s, 5.1s", "Lip-sync mismatch detected"],
  "metadata": { "total_frames_analyzed": 60, "lipsync_score": 38.2, "frame_timeline": [...] }
}`,
  },
  {
    method: "POST", path: "/api/v1/analyze/audio", tag: "Modalities",
    desc: "Synthetic speech detection using Wav2Vec2 + RawNet2 + prosody analysis.",
    body: `audio: File  # .mp3, .wav (required)`,
    response: `{
  "modality": "audio",
  "authenticity_score": 55.0,
  "confidence": 0.78,
  "flags": ["Unnatural prosody detected"],
  "metadata": { "wav2vec_score": 60.0, "rawnet_score": 51.2, "duration_sec": 12.4 }
}`,
  },
  {
    method: "POST", path: "/api/v1/analyze/text", tag: "Modalities",
    desc: "AI-generated text detection and misinformation signal analysis.",
    body: `text: String  # Any text content (required)`,
    response: `{
  "modality": "text",
  "authenticity_score": 67.3,
  "confidence": 0.65,
  "flags": []
}`,
  },
  {
    method: "WS", path: "/ws/live/{session_id}", tag: "Real-Time",
    desc: "WebSocket endpoint for real-time frame-by-frame live detection.",
    body: `# Send JSON messages:
{ "type": "frame", "data": "<base64 jpeg>" }
{ "type": "ping" }
{ "type": "end" }`,
    response: `# Receive JSON:
{ "type": "score", "score": 41.2, "risk": "MEDIUM",
  "frame": 42, "window_avg": 45.1, "alert": false }`,
  },
  {
    method: "GET", path: "/api/v1/health", tag: "System",
    desc: "System health check.",
    body: "# No body required",
    response: `{ "status": "healthy", "version": "2.0.0", "models_loaded": true }`,
  },
];

const METHOD_STYLE = {
  POST: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  GET:  "bg-green-500/15 text-green-400 border-green-500/30",
  WS:   "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

const TAGS = ["All", "Core", "Modalities", "Real-Time", "System"];

export default function ApiDocsPage() {
  const [activeTag,      setActiveTag]      = useState("All");
  const [expandedIndex,  setExpandedIndex]  = useState(0);
  const [copiedIndex,    setCopiedIndex]    = useState(null);

  const filtered = activeTag === "All" ? ENDPOINTS : ENDPOINTS.filter(e => e.tag === activeTag);

  const copyCode = (text, i) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(i);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="pt-20 min-h-screen">
      <div className="border-b border-white/5 bg-white/2">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">API Docs</h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Base URL: <code className="text-cyan-400 font-mono bg-white/5 px-2 py-0.5 rounded">http://localhost:8000</code>
            </p>
          </div>
          <a href="http://localhost:8000/api/docs" target="_blank" rel="noreferrer"
            className="px-4 py-2 bg-white/5 border border-white/10 text-gray-300 text-sm rounded-lg hover:bg-white/10 transition-colors">
            Open Swagger UI ↗
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <p className="text-xs text-gray-600 uppercase tracking-wider mb-3 font-mono">Categories</p>
          <div className="space-y-1">
            {TAGS.map(tag => (
              <button key={tag} onClick={() => setActiveTag(tag)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors
                  ${activeTag === tag ? "bg-cyan-500/15 text-cyan-400" : "text-gray-500 hover:text-white hover:bg-white/5"}`}>
                {tag}
              </button>
            ))}
          </div>

          <div className="mt-8 p-4 bg-white/3 border border-white/8 rounded-xl">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Quick Start</p>
            <pre className="text-xs text-green-400 font-mono leading-relaxed whitespace-pre-wrap">{`curl -X POST \\
  http://localhost:8000/\\
  api/v1/analyze/text \\
  -d "text=Suspicious content"`}</pre>
          </div>
        </div>

        {/* Endpoints */}
        <div className="lg:col-span-3 space-y-3">
          {filtered.map((ep, i) => (
            <div key={i} className="bg-white/3 border border-white/8 rounded-xl overflow-hidden">
              {/* Header */}
              <button className="w-full flex items-center gap-4 p-5 text-left hover:bg-white/3 transition-colors"
                onClick={() => setExpandedIndex(expandedIndex === i ? null : i)}>
                <span className={`text-xs font-bold font-mono px-2.5 py-1 rounded border ${METHOD_STYLE[ep.method]}`}>
                  {ep.method}
                </span>
                <code className="text-white font-mono text-sm flex-1">{ep.path}</code>
                <span className="text-xs px-2 py-0.5 bg-white/5 text-gray-500 rounded-full">{ep.tag}</span>
                <span className="text-gray-600">{expandedIndex === i ? "▲" : "▼"}</span>
              </button>

              {expandedIndex === i && (
                <div className="border-t border-white/5 p-5 space-y-4">
                  <p className="text-gray-400 text-sm">{ep.desc}</p>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-gray-600 uppercase tracking-wider font-mono">Request Body</p>
                      <button onClick={() => copyCode(ep.body, i * 10)}
                        className="text-xs text-gray-600 hover:text-cyan-400 transition-colors">
                        {copiedIndex === i * 10 ? "✓ Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="bg-black/40 border border-white/5 rounded-lg p-4 text-xs text-gray-300 font-mono overflow-x-auto whitespace-pre-wrap">{ep.body}</pre>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-gray-600 uppercase tracking-wider font-mono">Response</p>
                      <button onClick={() => copyCode(ep.response, i * 10 + 1)}
                        className="text-xs text-gray-600 hover:text-cyan-400 transition-colors">
                        {copiedIndex === i * 10 + 1 ? "✓ Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="bg-black/40 border border-white/5 rounded-lg p-4 text-xs text-green-300 font-mono overflow-x-auto whitespace-pre-wrap">{ep.response}</pre>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
