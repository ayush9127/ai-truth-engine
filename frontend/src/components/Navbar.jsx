import React, { useState, useEffect } from "react";

const NAV_ITEMS = [
  { id: "landing", label: "Home" },
  { id: "lab",     label: "⚗️ The Lab" },
  { id: "live",    label: "🔴 Live Feed" },
  { id: "reports", label: "📋 Reports" },
  { id: "api",     label: "API Docs" },
];

export default function Navbar({ page, setPage }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300
      ${scrolled ? "bg-[#020817]/95 backdrop-blur-xl border-b border-white/5 shadow-2xl" : "bg-transparent"}`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <button onClick={() => setPage("landing")} className="flex items-center gap-3 group">
          <div className="relative w-8 h-8">
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 opacity-80 group-hover:opacity-100 transition-opacity" />
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 blur-sm opacity-50 group-hover:opacity-80 transition-opacity" />
            <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-white">AI</span>
          </div>
          <span className="font-bold text-white tracking-tight">
            Truth<span className="text-cyan-400">Engine</span>
          </span>
          <span className="text-[10px] font-mono text-cyan-500/70 border border-cyan-500/30 px-1.5 py-0.5 rounded">v2.0</span>
        </button>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                ${page === item.id
                  ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                  : "text-gray-400 hover:text-white hover:bg-white/5"}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={() => setPage("lab")}
          className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-semibold rounded-lg
                     hover:from-cyan-400 hover:to-blue-500 transition-all duration-200 shadow-lg shadow-cyan-500/20"
        >
          Scan Now →
        </button>
      </div>
    </nav>
  );
}
