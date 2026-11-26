"use client";
import React, { useState } from 'react';

export default function ConnectAgent() {
  const [copied, setCopied] = useState(false);
  const endpoint = typeof window !== 'undefined' ? `${window.location.origin}/api/evaluate` : 'https://vercel.app';

  const snippet = `curl -X POST "${endpoint}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agentName": "OperationsAgent",
    "action": "Send email broadcast to client list"
  }'`;

  const copyCode = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-sm font-bold text-white font-mono">🔌 LIVE POLICY ENDPOINT (POST)</h2>
          <span className="text-[11px] font-mono bg-green-500/10 text-green-400 border border-green-500/30 px-2.5 py-0.5 rounded">READY FOR N8N / PYTHON / MAKE</span>
        </div>
        <p className="text-xs text-slate-400 mb-4">Point any external AI agent or n8n HTTP Request node to this URL before executing sensitive tools:</p>
        <div className="bg-[#0d1532] border border-[#1e294b] rounded-lg p-3 font-mono text-xs text-blue-400 select-all">{endpoint}</div>
      </div>

      <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-slate-300 font-mono">QUICK TEST / N8N HTTP REQUEST PAYLOAD</h3>
          <button onClick={copyCode} className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono px-3 py-1.5 rounded-lg">
            {copied ? '✓ COPIED!' : 'COPY SNIPPET'}
          </button>
        </div>
        <pre className="bg-[#020617] border border-[#1e294b] rounded-lg p-4 text-xs text-slate-300 font-mono overflow-x-auto">{snippet}</pre>
      </div>
    </div>
  );
}
