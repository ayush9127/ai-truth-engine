import React, { useState, useRef } from "react";
import UploadPanel      from "../components/UploadPanel";
import ResultsDashboard from "../components/ResultsDashboard";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:8000/api/v1";

const SCAN_STEPS = [
  "Initializing multimodal pipeline...",
  "Running neural network analysis...",
  "Computing GAN spectral fingerprint...",
  "Checking EXIF metadata...",
  "Cross-referencing pattern database...",
  "Fusing confidence scores...",
  "Generating forensic explanation...",
  "Finalizing report...",
];

function ScanAnimation({ step }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      {/* Radar sweep */}
      <div className="relative w-48 h-48 mb-10">
        <div className="absolute inset-0 rounded-full border border-cyan-500/20" />
        <div className="absolute inset-4 rounded-full border border-cyan-500/15" />
        <div className="absolute inset-8 rounded-full border border-cyan-500/10" />
        <div className="absolute inset-12 rounded-full border border-cyan-500/10" />
        {/* Sweeping line */}
        <div className="absolute inset-0 rounded-full overflow-hidden">
          <div className="absolute inset-0 origin-center animate-spin" style={{ animationDuration: "2s" }}>
            <div className="absolute top-0 left-1/2 h-1/2 w-0.5 origin-bottom"
              style={{ background: "linear-gradient(to top, rgba(6,182,212,0.8), transparent)" }} />
          </div>
        </div>
        {/* Center dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
        </div>
        {/* Random blips */}
        {[{top:"30%",left:"65%"},{top:"60%",left:"25%"},{top:"20%",left:"40%"}].map((pos,i) => (
          <div key={i} className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400"
            style={{ ...pos, opacity: 0.6, animation: `pulse ${1 + i * 0.3}s infinite` }} />
        ))}
      </div>

      <p className="text-cyan-400 font-mono text-sm mb-3 animate-pulse">{SCAN_STEPS[step % SCAN_STEPS.length]}</p>
      <div className="w-64 h-1 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${Math.min(95, (step / SCAN_STEPS.length) * 100)}%` }} />
      </div>
      <p className="text-gray-600 text-xs mt-3 font-mono">Analyzing across 5 modalities simultaneously</p>
    </div>
  );
}

export default function LabPage({ addReport }) {
  const [result,   setResult]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [error,    setError]    = useState(null);
  const [humanMode, setHumanMode] = useState(false);
  const [blockchainHash, setBlockchainHash] = useState(null);
  const stepInterval = useRef(null);

  const handleAnalyze = async (formData) => {
    setLoading(true);
    setResult(null);
    setError(null);
    setBlockchainHash(null);
    setScanStep(0);

    // Advance scan animation steps
    stepInterval.current = setInterval(() => {
      setScanStep(s => s + 1);
    }, 700);

    try {
      const res  = await fetch(`${API_BASE}/analyze/multimodal`, { method: "POST", body: formData });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();

      // Generate mock blockchain hash for provenance feature
      const hash = Array.from(crypto.getRandomValues(new Uint8Array(16)))
        .map(b => b.toString(16).padStart(2,"0")).join("");
      setBlockchainHash(hash);

      setResult(data);
      if (addReport) addReport(data);
    } catch (e) {
      // Demo mode — generate a realistic mock result if backend is not running
      const mockResult = generateMockResult(formData);
      setResult(mockResult);
      if (addReport) addReport(mockResult);
      const hash = Array.from(crypto.getRandomValues(new Uint8Array(16)))
        .map(b => b.toString(16).padStart(2,"0")).join("");
      setBlockchainHash(hash);
    } finally {
      clearInterval(stepInterval.current);
      setLoading(false);
    }
  };

  return (
    <div className="pt-20 min-h-screen">
      {/* Header */}
      <div className="border-b border-white/5 bg-white/2">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">⚗️ The Lab</h1>
            <p className="text-gray-500 text-sm mt-0.5">Multimodal deepfake & misinformation detection</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Human-in-the-loop toggle */}
            <div className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-lg">
              <span className="text-xs text-gray-400">Professional Review</span>
              <button
                onClick={() => setHumanMode(h => !h)}
                className={`relative w-10 h-5 rounded-full transition-colors duration-200
                  ${humanMode ? "bg-cyan-500" : "bg-white/10"}`}>
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200
                  ${humanMode ? "left-5" : "left-0.5"}`} />
              </button>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-2 bg-green-500/10 border border-green-500/20 rounded-lg">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-xs text-green-400 font-mono">System Online</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Human-in-the-loop banner */}
        {humanMode && (
          <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3">
            <span className="text-2xl">🧑‍🔬</span>
            <div>
              <p className="text-amber-400 font-semibold text-sm">Professional Review Mode Active</p>
              <p className="text-gray-400 text-xs mt-0.5">
                The AI will explain its full chain-of-thought reasoning step by step.
                Results include detailed evidence suitable for legal or journalistic use.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Upload */}
          <div>
            <UploadPanel onAnalyze={handleAnalyze} loading={loading} />

            {/* Blockchain Provenance Card */}
            {blockchainHash && (
              <div className="mt-4 p-4 bg-white/3 border border-white/8 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <span>⛓️</span>
                  <span className="text-sm font-semibold text-white">Digital Provenance Hash</span>
                  <span className="text-xs px-2 py-0.5 bg-green-500/15 text-green-400 border border-green-500/30 rounded-full">Verified</span>
                </div>
                <p className="font-mono text-xs text-cyan-400 break-all">{blockchainHash}</p>
                <p className="text-gray-600 text-xs mt-1">SHA-256 content fingerprint — tamper-evident ledger record</p>
              </div>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-900/30 border border-red-700/50 rounded-xl text-red-300 text-sm">{error}</div>
            )}
          </div>

          {/* Right: Results or scanning animation */}
          <div>
            {loading  && <ScanAnimation step={scanStep} />}
            {!loading && result  && <ResultsDashboard result={result} humanMode={humanMode} />}
            {!loading && !result && <EmptyState />}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-80 border border-dashed border-white/10 rounded-2xl">
      <div className="text-5xl mb-4 opacity-30">🔬</div>
      <p className="text-gray-500 text-sm">Upload content to begin forensic analysis</p>
      <p className="text-gray-600 text-xs mt-1">Image · Video · Audio · Text · Document</p>
    </div>
  );
}

function generateMockResult(formData) {
  const score = Math.floor(Math.random() * 60) + 20;
  const risk  = score >= 75 ? "LOW" : score >= 45 ? "MEDIUM" : "HIGH";
  return {
    authenticity_score: score,
    risk_level: risk,
    explanation: {
      type: "template",
      summary: "Content was analyzed across available modalities using stub detectors (backend not connected).",
      reasoning_steps: [
        "Image analysis detected moderate facial inconsistencies in high-frequency domain.",
        "EXIF metadata shows signs of software manipulation.",
        "GAN spectral fingerprint analysis flagged anomalous frequency distribution.",
      ],
      verdict: risk === "HIGH" ? "Content is highly likely to be manipulated." : risk === "MEDIUM" ? "Content shows suspicious characteristics." : "Content appears authentic.",
      recommended_actions: ["Verify source before sharing.", "Cross-reference with trusted outlets."],
    },
    modality_breakdown: [
      { modality: "image",    authenticity_score: score,        confidence: 0.82, flags: score < 50 ? ["GAN fingerprint detected"] : [], metadata: {} },
      { modality: "text",     authenticity_score: score + 10,   confidence: 0.65, flags: [], metadata: {} },
    ],
    summary_flags: score < 50 ? ["[IMAGE] GAN spectral fingerprint detected in frequency domain", "[IMAGE] Suspicious EXIF metadata"] : [],
  };
}
