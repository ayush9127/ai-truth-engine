import React, { useState } from "react";

const RISK_COLOR = {
  LOW:    "text-green-400 border-green-500/30 bg-green-500/10",
  MEDIUM: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  HIGH:   "text-red-400 border-red-500/30 bg-red-500/10",
};

function downloadJSON(report) {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url;
  a.download = `truth-engine-report-${report.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function ReportCard({ report, onSelect }) {
  const risk  = report.risk_level || "MEDIUM";
  const score = report.authenticity_score ?? 50;
  const date  = new Date(report.date).toLocaleString();

  return (
    <div className="bg-white/3 border border-white/8 rounded-xl p-5 hover:border-white/15 transition-all duration-200 cursor-pointer group"
      onClick={() => onSelect(report)}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-gray-500 font-mono">{date}</p>
          <p className="text-sm text-gray-400 mt-0.5">Session #{report.id}</p>
        </div>
        <span className={`text-xs font-bold px-3 py-1 rounded-full border ${RISK_COLOR[risk]}`}>
          {risk} RISK
        </span>
      </div>

      <div className="flex items-center gap-3 mb-3">
        <span className="text-3xl font-black text-white">{score}</span>
        <div className="flex-1">
          <div className="w-full bg-white/5 rounded-full h-1.5">
            <div className="h-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
              style={{ width: `${score}%` }} />
          </div>
          <p className="text-xs text-gray-600 mt-1">authenticity score</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {(report.modality_breakdown || []).map(m => (
            <span key={m.modality} className="text-xs px-2 py-0.5 bg-white/5 rounded-full text-gray-500 capitalize">
              {m.modality}
            </span>
          ))}
        </div>
        <button onClick={(e) => { e.stopPropagation(); downloadJSON(report); }}
          className="text-xs text-cyan-500 hover:text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity">
          ↓ Download
        </button>
      </div>
    </div>
  );
}

function ReportDetail({ report, onClose }) {
  const risk = report.risk_level || "MEDIUM";
  const exp  = report.explanation || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#0a1628] border border-white/10 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-white/8 sticky top-0 bg-[#0a1628]">
          <h2 className="text-lg font-bold text-white">Forensic Report #{report.id}</h2>
          <div className="flex items-center gap-3">
            <button onClick={() => downloadJSON(report)}
              className="text-sm px-3 py-1.5 bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 rounded-lg hover:bg-cyan-500/25 transition-colors">
              ↓ Download JSON
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl leading-none">×</button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Score */}
          <div className="flex items-center gap-4">
            <div className="text-5xl font-black text-white">{report.authenticity_score}</div>
            <div>
              <span className={`text-sm font-bold px-3 py-1 rounded-full border ${RISK_COLOR[risk]}`}>{risk} RISK</span>
              <p className="text-xs text-gray-500 mt-1">{new Date(report.date).toLocaleString()}</p>
            </div>
          </div>

          {/* Summary */}
          {exp.summary && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Summary</p>
              <p className="text-gray-300 text-sm">{exp.summary}</p>
            </div>
          )}

          {/* Reasoning */}
          {exp.reasoning_steps?.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Forensic Reasoning</p>
              <ul className="space-y-2">
                {exp.reasoning_steps.map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm text-gray-400">
                    <span className="text-cyan-500 font-mono text-xs mt-0.5 shrink-0">{i+1}.</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Verdict */}
          {exp.verdict && (
            <div className="p-4 bg-white/3 border border-white/8 rounded-xl">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Verdict</p>
              <p className="text-white text-sm">{exp.verdict}</p>
            </div>
          )}

          {/* Flags */}
          {report.summary_flags?.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Detected Signals</p>
              <ul className="space-y-1.5">
                {report.summary_flags.map((f, i) => (
                  <li key={i} className="flex gap-2 text-xs text-red-300 bg-red-900/20 border border-red-800/30 px-3 py-2 rounded-lg">
                    <span>⚠️</span><span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage({ reports }) {
  const [selected, setSelected] = useState(null);

  if (reports.length === 0) {
    return (
      <div className="pt-20 min-h-screen">
        <div className="border-b border-white/5 bg-white/2">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <h1 className="text-2xl font-black text-white">📋 Forensic Reports</h1>
            <p className="text-gray-500 text-sm mt-0.5">All your analysis results saved here</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <div className="text-5xl mb-4 opacity-30">📄</div>
          <p className="text-gray-500">No reports yet. Go to The Lab and analyze some content.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 min-h-screen">
      <div className="border-b border-white/5 bg-white/2">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">📋 Forensic Reports</h1>
            <p className="text-gray-500 text-sm mt-0.5">{reports.length} analysis report{reports.length > 1 ? "s" : ""}</p>
          </div>
          <div className="flex gap-3 text-sm text-gray-500">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" />{reports.filter(r => r.risk_level === "LOW").length} Safe</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500" />{reports.filter(r => r.risk_level === "MEDIUM").length} Suspicious</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" />{reports.filter(r => r.risk_level === "HIGH").length} Fake</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reports.map(r => (
            <ReportCard key={r.id} report={r} onSelect={setSelected} />
          ))}
        </div>
      </div>

      {selected && <ReportDetail report={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
