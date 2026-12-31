'use client';
import { useState } from 'react';

export default function ConnectAgent({ token, tenantName, keyPrefix, onRotated }: { token: string; tenantName: string; keyPrefix: string; onRotated: () => void }) {
  const [newKey, setNewKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rotateKey = async () => {
    setBusy(true);
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ workspaceMode: true, rotate: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (d.apiKey) { setNewKey(d.apiKey); onRotated(); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-6 space-y-3">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-bold text-white">Workspace API Key ({tenantName})</h2>
            <p className="text-xs text-slate-400">Active Key Prefix: <span className="font-mono text-emerald-400">{keyPrefix || 'None generated yet'}</span></p>
          </div>
          <button onClick={rotateKey} disabled={busy} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-xs font-semibold">
            {busy ? 'Generating...' : 'Generate / Rotate API Key'}
          </button>
        </div>
        {newKey && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-lg p-3 text-xs font-mono text-amber-200 break-all">
            🔑 Copy this key now (won&apos;t show again): <b>{newKey}</b>
          </div>
        )}
      </div>
    </div>
  );
}
