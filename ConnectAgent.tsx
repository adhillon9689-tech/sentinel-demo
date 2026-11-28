'use client';
import { useState } from 'react';

export default function ConnectAgent({ apiKey, setApiKey, tenantName, authError }: {
  apiKey: string; setApiKey: (k: string) => void; tenantName: string; authError: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [agencyName, setAgencyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [newKeyNotice, setNewKeyNotice] = useState<string | null>(null);

  const url = typeof window !== 'undefined' ? window.location.origin : 'https://vercel.app';
  const curl = `curl -X POST ${url}/api/evaluate -H "Content-Type: application/json" -H "x-api-key: ${apiKey}" -d '{"agentName":"CustomerSupportBot","action":"Send email broadcast to client list"}'`;

  const createWorkspace = async () => {
    if (!agencyName.trim()) return;
    setCreating(true);
    const res = await fetch('/api/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: agencyName }),
    });
    const d = await res.json();
    setCreating(false);
    if (res.ok && d.apiKey) {
      setApiKey(d.apiKey);
      setNewKeyNotice(`Workspace "${d.tenant}" created! Copy and save your secret API key now—it is hashed in Postgres and won't be shown again.`);
      setAgencyName('');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-[#0d1424] border border-blue-500/30 rounded-xl p-6 space-y-3">
        <h2 className="font-bold text-white text-sm uppercase tracking-wider">🚀 Create New Agency Workspace</h2>
        <p className="text-xs text-slate-400">Spin up an isolated tenant with its own SHA-256 hashed API key and default guardrail matrix.</p>
        <div className="flex gap-2">
          <input value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="e.g. Acme AI Agency" className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" />
          <button onClick={createWorkspace} disabled={creating} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg text-xs font-semibold">
            {creating ? 'Creating...' : '+ Generate Workspace & Key'}
          </button>
        </div>
        {newKeyNotice && <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">⚠️ {newKeyNotice}</p>}
      </div>

      <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-bold text-white">🔌 Active Workspace & cURL Payload</h2>
          <span className="text-xs font-mono text-emerald-400">{authError ? '401 BLOCKED' : `TENANT: ${tenantName}`}</span>
        </div>
        <div className="flex gap-2">
          <input value={apiKey} onChange={e => setApiKey(e.target.value)} className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300" />
          <button onClick={() => { setApiKey('sk_live_sentinel_demo_99x'); setNewKeyNotice(null); }} className="bg-slate-800 px-3 py-2 rounded-lg text-xs">Reset Demo Key</button>
        </div>
        <pre className="bg-[#070b14] border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 overflow-x-auto">{curl}</pre>
        <button onClick={() => { navigator.clipboard.writeText(curl); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="bg-blue-600 px-4 py-1.5 rounded-lg text-xs font-semibold">
          {copied ? '✅ Copied' : 'Copy cURL'}
        </button>
      </div>
    </div>
  );
}
