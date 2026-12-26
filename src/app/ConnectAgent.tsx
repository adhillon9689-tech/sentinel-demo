'use client';
import { useState } from 'react';

export default function ConnectAgent({ token, tenantName, keyPrefix, onRotated }: {
  token: string; tenantName: string; keyPrefix: string; onRotated: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  const url = typeof window !== 'undefined' ? window.location.origin : 'https://vercel.app';
  const displayKey = freshKey || keyPrefix || 'sk_live_YOUR_SECRET_KEY';
  const curl = `curl -X POST ${url}/api/evaluate -H "Content-Type: application/json" -H "x-api-key: ${displayKey}" -d '{"agentName":"CustomerSupportBot","action":"Send email broadcast to client list"}'`;

  const rotateKey = async () => {
    setRotating(true);
    const res = await fetch('/api/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rotate: true }),
    });
    const d = await res.json();
    setRotating(false);
    if (res.ok && d.apiKey) { setFreshKey(d.apiKey); onRotated(); }
  };

  return (
    <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-6 space-y-4 max-w-3xl">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-white">🔌 Agent API Key & Integration (`{tenantName}`)</h2>
        <button onClick={rotateKey} disabled={rotating} className="bg-amber-600 hover:bg-amber-500 px-3 py-1.5 rounded-lg text-xs font-semibold">
          {rotating ? 'Rotating...' : '🔄 Generate New API Key'}
        </button>
      </div>
      {freshKey && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 text-xs text-emerald-300 font-mono break-all">
          ✅ New Secret Key (copy now — hashed in Postgres): <b>{freshKey}</b>
        </div>
      )}
      <pre className="bg-[#070b14] border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 overflow-x-auto">{curl}</pre>
      <button onClick={() => { navigator.clipboard.writeText(curl); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="bg-blue-600 px-4 py-1.5 rounded-lg text-xs font-semibold">
        {copied ? '✅ Copied' : 'Copy cURL'}
      </button>
    </div>
  );
}
