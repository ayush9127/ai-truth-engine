// ReportExporter — download analysis result as JSON report
import React from "react";

export function ReportExporter({ result }) {
  const download = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = `ai-truth-engine-report-${Date.now()}.json`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <button onClick={download}
      className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700
                 text-gray-300 text-sm rounded-lg transition-colors border border-gray-700">
      📥 Download Report (JSON)
    </button>
  );
}

// BatchUpload — upload multiple files at once
export function BatchUpload({ apiBase }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 border border-dashed border-gray-700 rounded-xl text-gray-500">
      <div className="text-4xl mb-3">📦</div>
      <p className="text-sm">Batch upload coming soon</p>
      <p className="text-xs mt-1 text-gray-600">Upload and verify multiple files at once</p>
    </div>
  );
}

export default ReportExporter;
