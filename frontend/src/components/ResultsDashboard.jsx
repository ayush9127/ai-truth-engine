import React, { useState } from "react";

const RISK_COLORS = {
  LOW:    { bg: "bg-green-900/20",  border: "border-green-500/30",  text: "text-green-400",  bar: "bg-green-500",  glow: "shadow-green-500/20"  },
  MEDIUM: { bg: "bg-yellow-900/20", border: "border-yellow-500/30", text: "text-yellow-400", bar: "bg-yellow-500", glow: "shadow-yellow-500/20" },
  HIGH:   { bg: "bg-red-900/20",    border: "border-red-500/30",    text: "text-red-400",    bar: "bg-red-500",    glow: "shadow-red-500/20"    },
};

const MODALITY_ICONS = { image:"🖼️", video:"🎥", audio:"🎵", text:"📝", document:"📄" };

export default function ResultsDashboard({ result, humanMode }) {
  const [tab, setTab] = useState("overview");
  const risk   = result.risk_level || "MEDIUM";
  const colors = RISK_COLORS[risk] || RISK_COLORS.MEDIUM;
  const score  = result.authenticity_score ?? 50;

  return (
    <div className="space-y-4">
      {/* Score card */}
      <div className={`rounded-2xl border p-6 ${colors.bg} ${colors.border} shadow-xl ${colors.glow}`}>
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-widest font-mono mb-1">Authenticity Score</p>
            <p className={`text-6xl font-black ${colors.text} leading-none`}>
              {score}<span className="text-2xl text-gray-500">/100</span>
            </p>
          </div>
          <div className={`px-4 py-2 rounded-full border ${colors.border} ${colors.bg} flex items-center gap-2`}>
            <span className={`w-2 h-2 rounded-full ${colors.bar} animate-pulse`} />
            <span className={`text-sm font-bold ${colors.text}`}>
              {risk === "LOW" ? "✅ AUTHENTIC" : risk === "MEDIUM" ? "⚠️ SUSPICIOUS" : "🚨 LIKELY FAKE"}
            </span>
          </div>
        </div>
        <div className="w-full bg-black/30 rounded-full h-2.5">
          <div className={`h-2.5 rounded-full transition-all duration-1000 ${colors.bar}`}
            style={{ width: `${score}%` }} />
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-1.5 font-mono">
          <span>Fake (0)</span><span>Authentic (100)</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/3 border border-white/8 rounded-xl p-1">
        {["overview", "heatmap", "explanation", "flags"].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg capitalize transition-all duration-200
              ${tab === t ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"}`}>
            {t === "heatmap" ? "🗺 Heatmap" : t === "explanation" ? "🧠 Explain" : t === "flags" ? "⚠️ Flags" : "📊 Overview"}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="min-h-48">
        {tab === "overview"     && <ModalityBreakdown breakdown={result.modality_breakdown} />}
        {tab === "heatmap"      && <HeatmapPanel breakdown={result.modality_breakdown} />}
        {tab === "explanation"  && <ExplanationPanel explanation={result.explanation} humanMode={humanMode} />}
        {tab === "flags"        && <FlagsPanel flags={result.summary_flags} />}
      </div>
    </div>
  );
}

function ModalityBreakdown({ breakdown = [] }) {
  if (!breakdown.length) return <p className="text-gray-600 text-sm text-center py-8">No modality data available.</p>;
  return (
    <div className="space-y-3">
      {breakdown.map(m => {
        const s = m.authenticity_score ?? 50;
        const col = s >= 75 ? "bg-green-500" : s >= 45 ? "bg-yellow-500" : "bg-red-500";
        return (
          <div key={m.modality} className="bg-white/3 border border-white/8 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-white capitalize">
                {MODALITY_ICONS[m.modality] || "🔎"} {m.modality}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">Confidence: {Math.round((m.confidence||0)*100)}%</span>
                <span className="text-sm font-bold text-white">{s}/100</span>
              </div>
            </div>
            <div className="w-full bg-black/30 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full transition-all duration-700 ${col}`} style={{ width: `${s}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function HeatmapPanel({ breakdown = [] }) {
  const heatmaps = breakdown.filter(m => m.heatmap_url);
  if (!heatmaps.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-600">
        <div className="text-4xl mb-3 opacity-40">🗺️</div>
        <p className="text-sm">GradCAM heatmaps available when full ML models are loaded.</p>
        <p className="text-xs mt-1 text-gray-700">Heatmaps highlight manipulated regions in images.</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {heatmaps.map(m => (
        <div key={m.modality} className="bg-white/3 border border-white/8 rounded-xl overflow-hidden">
          <p className="text-xs text-gray-400 px-4 py-2 border-b border-white/5 capitalize">
            {MODALITY_ICONS[m.modality]} {m.modality} — GradCAM Attention Map
          </p>
          <img src={m.heatmap_url} alt={`${m.modality} heatmap`} className="w-full" />
        </div>
      ))}
    </div>
  );
}

function ExplanationPanel({ explanation, humanMode }) {
  if (!explanation) return <p className="text-gray-600 text-sm text-center py-8">No explanation generated.</p>;

  return (
    <div className="space-y-4 text-sm">
      {humanMode && (
        <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
          <span>🧑‍🔬</span>
          <span className="text-amber-400 text-xs font-medium">Professional Review Mode — Full reasoning chain shown</span>
        </div>
      )}
      {explanation.summary && (
        <p className="text-gray-300 leading-relaxed">{explanation.summary}</p>
      )}
      {explanation.reasoning_steps?.length > 0 && (
        <div>
          <p className="text-xs text-gray-600 uppercase tracking-wider mb-2 font-mono">Reasoning Chain</p>
          <ul className="space-y-2">
            {explanation.reasoning_steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-gray-400 bg-white/3 border border-white/5 rounded-lg px-3 py-2">
                <span className="text-cyan-500 font-mono text-xs mt-0.5 shrink-0">{i+1}.</span>
                <span className="text-xs leading-relaxed">{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {explanation.verdict && (
        <div className="p-4 bg-white/3 border border-white/8 rounded-xl">
          <p className="text-xs text-gray-600 uppercase tracking-wider mb-1 font-mono">Verdict</p>
          <p className="text-white text-sm">{explanation.verdict}</p>
        </div>
      )}
      {explanation.recommended_actions?.length > 0 && (
        <div>
          <p className="text-xs text-gray-600 uppercase tracking-wider mb-2 font-mono">Recommended Actions</p>
          <ul className="space-y-1.5">
            {explanation.recommended_actions.map((a, i) => (
              <li key={i} className="flex gap-2 text-xs text-gray-400">
                <span className="text-cyan-500">→</span><span>{a}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {explanation.type === "llm" && explanation.text && (
        <p className="text-gray-300 text-xs leading-relaxed whitespace-pre-wrap bg-white/3 border border-white/5 rounded-lg p-4">{explanation.text}</p>
      )}
    </div>
  );
}

function FlagsPanel({ flags = [] }) {
  if (!flags.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-green-400">
        <div className="text-4xl mb-3">✅</div>
        <p className="text-sm font-semibold">No suspicious signals detected</p>
        <p className="text-xs text-gray-600 mt-1">All modalities passed authenticity checks</p>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {flags.map((flag, i) => (
        <li key={i} className="flex gap-3 items-start bg-red-900/15 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-300">
          <span className="text-red-400 shrink-0">⚠️</span>
          <span className="text-xs leading-relaxed">{flag}</span>
        </li>
      ))}
    </ul>
  );
}
