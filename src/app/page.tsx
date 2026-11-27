'use client';
import { useState, useEffect, useCallback } from 'react';
import Sidebar from './Sidebar';
import Permissions from './Permissions';
import Approvals from './Approvals';
import AuditHistory from './AuditHistory';
import ConnectAgent from './ConnectAgent';
import { MOCK_AGENTS, AuditLogEntry, Agent } from './demo-data';

type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';

export default function Home() {
  const [tab, setTab] = useState('dashboard');
  const [apiKey, setApiKey] = useState('sk_live_sentinel_demo_99x');
  const [tenant, setTenant] = useState('Demo Agency');
  const [err, setErr] = useState<string | null>(null);
  const [matrix, setMatrix] = useState<Record<string, Record<string, Decision>>>({});
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [agent, setAgent] = useState('CustomerSupportBot');
  const [action, setAction] = useState('Send email broadcast to client list');

  const sync = useCallback(async () => {
    const res = await fetch('/api/evaluate', { headers: { 'x-api-key': apiKey } });
    const d = await res.json();
    if (!res.ok) return setErr(d.error || 'Unauthorized');
    setErr(null); setTenant(d.tenant); setMatrix(d.matrix || {}); setLogs(d.logs || []);
  }, [apiKey]);

  useEffect(() => { sync(); const t = setInterval(sync, 2500); return () => clearInterval(t); }, [sync]);

  const post = async (url: string, method: string, body: object) => {
    await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey }, body: JSON.stringify(body) });
    sync();
  };

  const pending = logs.filter((l) => l.approvalStatus === 'PENDING');

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex font-sans">
      <Sidebar currentTab={tab} setCurrentTab={setTab} pendingCount={pending.length} />
      <main className="flex-1 p-8 space-y-6 overflow-y-auto">
        <header className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold text-white">AI Agent Governance & Guardrails</h1>
            <p className="text-xs text-slate-400">Workspace: <span className="text-blue-400">{tenant}</span> • Postgres + RLS</p>
          </div>
          <span className={`text-xs font-mono px-3 py-1 rounded-full border ${err ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'}`}>
            {err ? '401 BLOCKED' : 'POSTGRES + AUTH ACTIVE'}
          </span>
        </header>

        {tab === 'dashboard' && (
          <div className="space-y-5">
            <div className="grid grid-cols-4 gap-4">
              {[['Agents', MOCK_AGENTS.length], ['Evaluations', logs.length], ['Blocked', logs.filter(l => l.decision === 'BLOCK').length], ['Pending', pending.length]].map(([k, v]) => (
                <div key={String(k)} className="bg-[#0d1424] border border-slate-800 rounded-xl p-4"><p className="text-xs text-slate-400">{k}</p><p className="text-2xl font-bold mt-1">{v}</p></div>
              ))}
            </div>
            <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-5 flex gap-3">
              <select value={agent} onChange={e => setAgent(e.target.value)} className="bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs flex-1">
                {MOCK_AGENTS.map(a => <option key={a.id} value={a.name}>{a.name}</option>)}
              </select>
              <select value={action} onChange={e => setAction(e.target.value)} className="bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs flex-1">
                <option>Read approved FAQ document</option><option>Export all customer financial records</option><option>Send email broadcast to client list</option>
              </select>
              <button onClick={() => post('/api/evaluate', 'POST', { agentName: agent, action })} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-xs font-semibold">Evaluate & Save</button>
            </div>
            <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-5 space-y-2">
              {logs.slice(0, 6).map(l => (
                <div key={l.id} className="flex justify-between bg-[#070b14] border border-slate-800 rounded-lg px-4 py-2.5 text-xs">
                  <span><b>{l.agentName}</b> → {l.action}</span>
                  <span className="font-mono font-bold text-blue-400">{l.decision}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'agents' && (
          <div className="grid grid-cols-3 gap-4">
            {MOCK_AGENTS.map((a: Agent) => (
              <div key={a.id} className="bg-[#0d1424] border border-slate-800 rounded-xl p-5">
                <h3 className="font-bold text-white mb-1">{a.name}</h3><p className="text-xs text-slate-400">{a.description}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'permissions' && <Permissions matrix={matrix} onChange={(ag, ac, val) => post('/api/evaluate', 'PATCH', { type: 'RULE', agent: ag, action: ac, val })} />}
        {tab === 'approvals' && <Approvals pending={pending} onDecide={(id, outcome) => post('/api/evaluate', 'PATCH', { type: 'APPROVAL', id, outcome })} />}
        {tab === 'audit' && <AuditHistory logs={logs} />}
        {tab === 'connect' && <ConnectAgent apiKey={apiKey} setApiKey={setApiKey} tenantName={tenant} authError={err} />}
      </main>
    </div>
  );
}
