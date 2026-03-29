import React, { useState, useRef } from "react";

const MODALITIES = [
  { id: "image",    label: "Image",    icon: "🖼️", accept: ".jpg,.jpeg,.png,.gif,.webp", types: ["image/"] },
  { id: "video",    label: "Video",    icon: "🎥", accept: ".mp4,.mov,.avi,.webm",       types: ["video/"] },
  { id: "audio",    label: "Audio",    icon: "🎵", accept: ".mp3,.wav,.ogg,.flac",       types: ["audio/"] },
  { id: "document", label: "Document", icon: "📄", accept: ".pdf,.docx,.doc",            types: ["application/"] },
];

function detectType(file) {
  for (const m of MODALITIES) {
    if (m.types.some(t => file.type.startsWith(t))) return m.id;
  }
  return "document";
}

export default function UploadPanel({ onAnalyze, loading }) {
  const [files, setFiles] = useState({});
  const [text,  setText]  = useState("");
  const [drag,  setDrag]  = useState(false);
  const inputRef = useRef();

  const addFile = (file) => {
    const type = detectType(file);
    setFiles(prev => ({ ...prev, [type]: file }));
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDrag(false);
    Array.from(e.dataTransfer.files).forEach(addFile);
  };

  const handleSubmit = () => {
    const fd = new FormData();
    Object.entries(files).forEach(([k, v]) => fd.append(k, v));
    if (text.trim()) fd.append("text", text.trim());
    onAnalyze(fd);
  };

  const hasContent = Object.keys(files).length > 0 || text.trim().length > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-white">Upload Content</h2>
        <span className="text-xs text-gray-600 font-mono">
          {Object.keys(files).length} file{Object.keys(files).length !== 1 ? "s" : ""} loaded
        </span>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current.click()}
        className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200
          ${drag
            ? "border-cyan-400 bg-cyan-500/10 scale-[1.01]"
            : "border-white/10 bg-white/2 hover:border-white/20 hover:bg-white/4"}`}
      >
        {/* Background glow on drag */}
        {drag && <div className="absolute inset-0 rounded-2xl bg-cyan-500/5 pointer-events-none" />}
        <div className="text-4xl mb-3">📁</div>
        <p className="text-gray-300 text-sm font-semibold mb-1">Drop any file here</p>
        <p className="text-gray-600 text-xs">Image · Video · Audio · PDF · Document</p>
        <p className="text-gray-700 text-xs mt-2">or click to browse</p>
        <input
          ref={inputRef}
          type="file"
          accept={MODALITIES.map(m => m.accept).join(",")}
          className="hidden"
          multiple
          onChange={e => Array.from(e.target.files).forEach(addFile)}
        />
      </div>

      {/* Modality quick-add buttons */}
      <div className="grid grid-cols-4 gap-2">
        {MODALITIES.map(m => {
          const loaded = !!files[m.id];
          return (
            <label key={m.id}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border cursor-pointer transition-all duration-200
                ${loaded
                  ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-400"
                  : "border-white/8 bg-white/3 text-gray-500 hover:border-white/15 hover:text-gray-300"}`}>
              <span className="text-xl">{m.icon}</span>
              <span className="text-xs font-medium">{m.label}</span>
              {loaded && <span className="text-[10px] text-cyan-400">✓ Loaded</span>}
              <input type="file" accept={m.accept} className="hidden"
                onChange={e => e.target.files[0] && setFiles(p => ({ ...p, [m.id]: e.target.files[0] }))} />
            </label>
          );
        })}
      </div>

      {/* Loaded file chips */}
      {Object.entries(files).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(files).map(([type, file]) => (
            <div key={type} className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-gray-300">
              <span>{MODALITIES.find(m => m.id === type)?.icon}</span>
              <span className="max-w-[120px] truncate">{file.name}</span>
              <button onClick={() => setFiles(p => { const n = {...p}; delete n[type]; return n; })}
                className="text-gray-600 hover:text-red-400 transition-colors ml-1">✕</button>
            </div>
          ))}
        </div>
      )}

      {/* Text input */}
      <div>
        <label className="text-xs text-gray-500 mb-2 block uppercase tracking-wider font-mono">Or paste text</label>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          rows={3}
          placeholder="Paste news article, social post, or any text to verify..."
          className="w-full bg-white/3 border border-white/8 rounded-xl px-4 py-3 text-sm text-white
                     placeholder-gray-700 focus:outline-none focus:border-cyan-500/50 focus:bg-white/5 resize-none transition-colors"
        />
      </div>

      {/* Analyze button */}
      <button
        onClick={handleSubmit}
        disabled={!hasContent || loading}
        className={`w-full py-4 rounded-xl font-bold text-sm transition-all duration-200
          ${hasContent && !loading
            ? "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-2xl shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:scale-[1.01]"
            : "bg-white/5 text-gray-600 cursor-not-allowed border border-white/5"}`}
      >
        {loading ? "⚙️ Analyzing..." : "🔍 Run Forensic Analysis"}
      </button>

      <p className="text-center text-xs text-gray-700">
        Results in 2–5 seconds · No data stored · Free to use
      </p>
    </div>
  );
}
