import React, { useEffect, useState } from "react";

const STATS = [
  { value: "500K+", label: "Deepfakes Detected in 2023" },
  { value: "$25B",  label: "Fraud Losses from Deepfakes" },
  { value: "96%",   label: "Deepfakes Target Women" },
  { value: "41.5%", label: "Market CAGR Through 2030" },
];

const FEATURES = [
  { icon: "🖼️", title: "Image Forensics",      desc: "EfficientNet-B4 + GAN spectral fingerprinting via FFT + EXIF metadata analysis" },
  { icon: "🎥", title: "Video Analysis",        desc: "Frame-level deepfake detection + lip-sync mismatch + temporal consistency scoring" },
  { icon: "🎵", title: "Audio Anti-Spoofing",   desc: "Wav2Vec2 + RawNet2 models + prosody analysis + splice artifact detection" },
  { icon: "📝", title: "Text Verification",     desc: "AI-generated text detection + misinformation signals + source credibility" },
  { icon: "📄", title: "Document Forensics",    desc: "LayoutLM document analysis + metadata tampering + font inconsistency detection" },
  { icon: "🔴", title: "Live Detection",        desc: "Real-time WebSocket stream analysis with sub-second latency and pulse alerts" },
  { icon: "🧠", title: "XAI Explanation",       desc: "Mistral-7B chain-of-thought forensic narrative — human-readable, legally admissible" },
  { icon: "⛓️", title: "Blockchain Provenance", desc: "SHA-256 content hashing with digital provenance ledger for verified originals" },
];

const TRUSTED = ["Reuters", "NDTV", "AFP", "CERT-In", "Alt News", "BOOM"];

function AnimatedCounter({ target, suffix = "" }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const num = parseFloat(target.replace(/[^0-9.]/g, ""));
    const steps = 60;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setCount(Math.min(num, (num * i) / steps));
      if (i >= steps) clearInterval(interval);
    }, 20);
    return () => clearInterval(interval);
  }, [target]);
  const prefix = target.startsWith("$") ? "$" : "";
  const pct    = target.endsWith("%") ? "%" : "";
  const plus   = target.endsWith("+") ? "+" : "";
  return <>{prefix}{count >= 1000 ? Math.round(count).toLocaleString() : count.toFixed(count < 10 ? 1 : 0)}{pct}{plus}{suffix}</>;
}

export default function LandingPage({ setPage }) {
  return (
    <div className="relative overflow-hidden">
      {/* Background grid + glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0"
          style={{ backgroundImage: "linear-gradient(rgba(6,182,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.03) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(6,182,212,0.06) 0%, transparent 70%)" }} />
      </div>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-6 max-w-7xl mx-auto text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/5 text-cyan-400 text-sm font-mono mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          ET GenAI Hackathon — Round 2 Finalist
        </div>

        <h1 className="text-6xl md:text-7xl font-black tracking-tight mb-6 leading-none">
          <span className="text-white">The World's First</span>
          <br />
          <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
            Multimodal Truth Engine
          </span>
        </h1>

        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Detect deepfakes across image, video, audio, text and documents — with
          AI-generated forensic explanations. Real trust in a world of synthetic reality.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
          <button onClick={() => setPage("lab")}
            className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-lg rounded-xl
                       hover:from-cyan-400 hover:to-blue-500 transition-all duration-200 shadow-2xl shadow-cyan-500/30
                       hover:shadow-cyan-500/50 hover:scale-105">
            🔍 Start Scanning Free
          </button>
          <button onClick={() => setPage("live")}
            className="px-8 py-4 bg-white/5 border border-white/10 text-white font-semibold text-lg rounded-xl
                       hover:bg-white/10 transition-all duration-200">
            🔴 Try Live Detection
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {STATS.map(({ value, label }) => (
            <div key={label} className="bg-white/3 border border-white/8 rounded-2xl p-6 backdrop-blur-sm">
              <div className="text-3xl font-black text-cyan-400 mb-1">
                <AnimatedCounter target={value} />
              </div>
              <div className="text-xs text-gray-500 leading-tight">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Trusted by */}
      <section className="py-12 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-center text-xs text-gray-600 uppercase tracking-widest mb-8">Designed for organizations like</p>
          <div className="flex flex-wrap items-center justify-center gap-8">
            {TRUSTED.map(name => (
              <span key={name} className="text-gray-600 font-bold text-lg tracking-tight hover:text-gray-400 transition-colors cursor-default">
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black text-white mb-4">Five Modalities. One Platform.</h2>
          <p className="text-gray-400 max-w-xl mx-auto">Every vector of digital deception, covered by a single unified detection system.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ icon, title, desc }) => (
            <div key={title}
              className="group relative bg-white/3 border border-white/8 rounded-2xl p-6
                         hover:bg-cyan-500/5 hover:border-cyan-500/30 transition-all duration-300 cursor-default">
              <div className="text-3xl mb-4">{icon}</div>
              <h3 className="font-bold text-white text-sm mb-2">{title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{desc}</p>
              <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ background: "radial-gradient(circle at 50% 0%, rgba(6,182,212,0.05) 0%, transparent 60%)" }} />
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <h2 className="text-4xl font-black text-white text-center mb-16">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: "01", title: "Upload",  desc: "Drop any image, video, audio, text or document into the platform." },
            { step: "02", title: "Analyze", desc: "5 parallel detectors run simultaneously across all modalities." },
            { step: "03", title: "Fuse",    desc: "Confidence-weighted fusion combines all signals into one score." },
            { step: "04", title: "Explain", desc: "Mistral-7B generates a forensic report in plain language." },
          ].map(({ step, title, desc }) => (
            <div key={step} className="relative">
              <div className="text-6xl font-black text-white/5 mb-4 font-mono">{step}</div>
              <h3 className="text-white font-bold text-lg mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto bg-gradient-to-br from-cyan-500/10 to-blue-600/10 border border-cyan-500/20 rounded-3xl p-12">
          <h2 className="text-4xl font-black text-white mb-4">Ready to Find the Truth?</h2>
          <p className="text-gray-400 mb-8">Free to use. No signup required. Results in seconds.</p>
          <button onClick={() => setPage("lab")}
            className="px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-lg rounded-xl
                       hover:scale-105 transition-all duration-200 shadow-2xl shadow-cyan-500/30">
            Launch The Lab →
          </button>
        </div>
      </section>
    </div>
  );
}
