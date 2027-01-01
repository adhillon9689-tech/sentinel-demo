'use client';
import { useState } from 'react';

export default function ConnectAgent({ token, tenantName, keyPrefix, onRotated }: { token: string; tenantName: string; keyPrefix: string; onRotated: (prefix?: string) => void }) {
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const endpoint = typeof window !== 'undefined' ? `${window.location.origin}/api/evaluate` : '/api/evaluate';

  const rotateKey = async () => {
    setBusy(true);
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ workspaceMode: true, rotate: true }),
    });
    const d = await res.json().catch(() => ({}));
    if (d.apiKey) {
      setNewKey(d.apiKey);
      onRotated(d.keyPrefix);
    }
    setBusy(false);
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h2 className="font-semibold text-slate-900 text-base">Workspace API Key ({tenantName})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Active Key Prefix: <span className="font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">{keyPrefix || 'Not generated'}</span></p>
          </div>
          <button onClick={rotateKey} disabled={busy} className="bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-xs font-medium transition-all">
            {busy ? 'Generating Key...' : 'Generate / Rotate Key'}
          </button>
        </div>

        {newKey && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="text-xs text-amber-900 font-mono break-all">
              <span className="font-sans font-semibold block text-amber-800 mb-1">Copy now — shown once for security:</span>
              {newKey}
            </div>
            <button onClick={() => copyText(newKey)} className="bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-all">
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-3">
        <h3 className="font-semibold text-slate-900 text-sm">Runtime Enforcement Snippet (Check Before Tool Execution)</h3>
        <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">{`const res = await fetch("${endpoint}", {
  method: "POST",
  headers: { "x-api-key": process.env.SENTINEL_API_KEY, "Content-Type": "application/json" },
  body: JSON.stringify({ agentName: "StripeRefundBot", action: "Issue refund over £50" })
});
const { decision } = await res.json();
if (decision !== "ALLOW") throw new Error("Blocked by Sentinel: " + decision);`}</pre>
      </div>
    </div>
  );
}
