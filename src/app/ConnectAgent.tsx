'use client';
import { useState } from 'react';

export default function ConnectAgent({ apiKey, setApiKey, tenantName, authError }: {
  apiKey: string; setApiKey: (k: string) => void; tenantName: string; authError: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.origin : 'https://vercel.app';
  const curl = `curl -X POST ${url}/api/evaluate -H "Content-Type: application/json" -H "x-api-key: ${apiKey}" -d '{"agentName":"CustomerSupportBot","action":"Send email broadcast to client list"}'`;

  return (
    <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-6 space-y-4 max-w-3xl">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-white">🔌 Connect External Agent (`v0.3` Authenticated API)</h2>
        <span className="text-xs font-mono text-emerald-400">{authError ? '401 BLOCKED' : `TENANT: ${tenantName}`}</span>
      </div>
      <div className="flex gap-2">
        <input value={apiKey} onChange={e => setApiKey(e.target.value)} className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300" />
        <button onClick={() => setApiKey('sk_live_sentinel_demo_99x')} className="bg-slate-800 px-3 py-2 rounded-lg text-xs">Reset Key</button>
      </div>
      <pre className="bg-[#070b14] border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 overflow-x-auto">{curl}</pre>
      <button onClick={() => { navigator.clipboard.writeText(curl); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="bg-blue-600 px-4 py-1.5 rounded-lg text-xs font-semibold">
        {copied ? '✅ Copied' : 'Copy cURL'}
      </button>
    </div>
  );
}
