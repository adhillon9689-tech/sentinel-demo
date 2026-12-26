'use client';
import { useState, useEffect, useCallback } from 'react';
import AuthScreen from './AuthScreen';
import Sidebar from './Sidebar';
import Permissions from './Permissions';
import Approvals from './Approvals';
import AuditHistory from './AuditHistory';
import ConnectAgent from './ConnectAgent';
import { MOCK_AGENTS, AuditLogEntry, Agent } from './demo-data';

type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';

async function safeJson(res: Response) {
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { error: `HTTP ${res.status}: ${text.slice(0, 120)}` }; }
}

export default function Home() {
  const [session, setSession] = useState<{ access_token: string; email: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [needsWorkspace, setNeedsWorkspace] = useState(false);
  const [agencyName, setAgencyName] = useState('');
  const [wsError, setWsError] = useState<string | null>(null);
  const [initialKey, setInitialKey] = useState<string | null>(null);

  const [tab, setTab] = useState('dashboard');
  const [tenant, setTenant] = useState('');
  const [keyPrefix, setKeyPrefix] = useState('');
  const [matrix, setMatrix] = useState<Record<string, Record<string, Decision>>>({});
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [agent, setAgent] = useState('CustomerSupportBot');
  const [action, setAction] = useState('Send email broadcast to client list');

  useEffect(() => {
    const saved = localStorage.getItem('sentinel_session');
    if (saved) setSession(JSON.parse(saved));
    setReady(true);
  }, []);

  const token = session?.access_token || '';

  const sync = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/evaluate', { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 401) { localStorage.removeItem('sentinel_session'); return setSession(null); }
    const d = await safeJson(res);
    if (d.needsWorkspace) return setNeedsWorkspace(true);
    if (res.ok) {
      setNeedsWorkspace(false); setTenant(d.tenant); setKeyPrefix(d.keyPrefix); setMatrix(d.matrix || {}); setLogs(d.logs || []);
    }
  }, [token]);

  useEffect(() => { sync(); const t = setInterval(sync, 2500); return () => clearInterval(t); }, [sync]);

  const createWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setWsError(null);
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ workspaceMode: true, name: agencyName }),
    });
    const d = await safeJson(res);
    if (!res.ok) return setWsError(d.error || 'Failed to create workspace');
    setInitialKey(d.apiKey); setNeedsWorkspace(false); sync();
  };

  const post = async (method: string, body: object) => {
    await fetch('/api/evaluate', { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    sync();
  };

  if (!ready) return <div className="min-h-screen bg-[#050811]" />;
  if (!session) return <AuthScreen onAuth={setSession} />;

  if (needsWorkspace) {
    return (
      <div className="min-h-screen bg-[#050811] text-slate-100 flex items-center justify-center p-4">
        <form onSubmit={createWorkspace} className="w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl p-8 space-y-4">
          <h2 className="text-lg font-bold text-white">🚀 Name Your Agency Workspace</h2>
          <p className="text-xs text-slate-400">Signed in as <b>{session.email}</b>. Create your private Sentinel workspace to generate your agent API key.</p>
          {wsError && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">{wsError}</p>}
          <input required value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="e.g. Acme AI Agency" className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white" />
          <button className="w-full bg-emerald-600 hover:bg-emerald-500 py-2.5 rounded-lg text-xs font-semibold">Create Private Workspace</button>
        </form>
      </div>
    );
  }

  const pending = logs.filter((l) => l.approvalStatus === 'PENDING');

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex font-sans">
      <Sidebar currentTab={tab} setCurrentTab={setTab} pendingCount={pending.length} />
      <main className="flex-1 p-8 space-y-6 overflow-y-auto">
        <header className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold text-white">AI Agent Governance & Guardrails</h1>
            <p className="text-xs text-slate-400">Workspace: <span className="text-blue-400">{tenant}</span> • {session.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">USER + RLS ACTIVE</span>
            <button onClick={() => { localStorage.removeItem('sentinel_session'); setSession(null); }} className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-300">Sign Out</button>
          </div>
        </header>

        {initialKey && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 flex justify-between items-center gap-4">
            <span className="text-xs text-amber-200 font-mono break-all">🔑 Save your new agent API key now (won&apos;t show again): <b>{initialKey}</b></span>
            <button onClick={() => setInitialKey(null)} className="text-xs bg-slate-800 px-3 py-1 rounded-lg shrink-0">Dismiss</button>
          </div>
        )}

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
              <button onClick={() => post('POST', { agentName: agent, action })} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-xs font-semibold">Evaluate & Save</button>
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

        {tab === 'permissions' && <Permissions matrix={matrix} onChange={(ag, ac, val) => post('PATCH', { type: 'RULE', agent: ag, action: ac, val })} />}
        {tab === 'approvals' && <Approvals pending={pending} onDecide={(id, outcome) => post('PATCH', { type: 'APPROVAL', id, outcome })} />}
        {tab === 'audit' && <AuditHistory logs={logs} />}
        {tab === 'connect' && <ConnectAgent token={token} tenantName={tenant} keyPrefix={keyPrefix} onRotated={sync} />}
      </main>
    </div>
  );
}
