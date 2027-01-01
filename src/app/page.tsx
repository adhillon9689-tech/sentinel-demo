'use client';
import { useState, useEffect, useCallback } from 'react';
import AuthScreen from './AuthScreen';
import Sidebar from './Sidebar';
import Permissions from './Permissions';
import Approvals from './Approvals';
import AuditHistory from './AuditHistory';
import ConnectAgent from './ConnectAgent';
import { AuditLogEntry } from './demo-data';

type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';
type AgentItem = { id: string; name: string; description: string };

export default function Home() {
  const [session, setSession] = useState<{ access_token: string; email: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [needsWs, setNeedsWs] = useState(false);
  const [wsName, setWsName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [tab, setTab] = useState('dashboard');
  const [data, setData] = useState<{ tenant: string; keyPrefix: string; agents: AgentItem[]; actions: string[]; matrix: Record<string, Record<string, Decision>>; logs: AuditLogEntry[] }>({ tenant: '', keyPrefix: '', agents: [], actions: [], matrix: {}, logs: [] });
  const [simAgent, setSimAgent] = useState('');
  const [simAction, setSimAction] = useState('');
  const [newAgent, setNewAgent] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { const s = localStorage.getItem('sentinel_session'); if (s) setSession(JSON.parse(s)); setReady(true); }, []);
  const token = session?.access_token || '';
  const signOut = () => { localStorage.removeItem('sentinel_session'); setSession(null); setNeedsWs(false); setErr(null); };

  const applyPayload = useCallback((d: Record<string, unknown>) => {
    if (d.needsWorkspace) return setNeedsWs(true);
    if (d.tenant) {
      setNeedsWs(false);
      setData(d as typeof data);
      const ags = (d.agents as AgentItem[]) || [];
      const acts = (d.actions as string[]) || [];
      setSimAgent((p) => p || ags[0]?.name || 'CustomerSupportBot');
      setSimAction((p) => p || acts[0] || 'Send email broadcast to client list');
    }
  }, []);

  const sync = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/evaluate', { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 401) return signOut();
    const d = await res.json().catch(() => ({}));
    if (res.ok) applyPayload(d);
  }, [token, applyPayload]);

  useEffect(() => { sync(); const t = setInterval(sync, 2500); return () => clearInterval(t); }, [sync]);

  const call = async (method: string, body: Record<string, unknown>) => {
    setErr(null);
    if (body.type === 'RULE') {
      const ag = String(body.agent), ac = String(body.action), val = body.val as Decision;
      setData((prev) => ({
        ...prev,
        agents: prev.agents.some((a) => a.name === ag) ? prev.agents : [...prev.agents, { id: ag, name: ag, description: '' }],
        actions: prev.actions.includes(ac) ? prev.actions : [...prev.actions, ac],
        matrix: { ...prev.matrix, [ag]: { ...(prev.matrix[ag] || {}), [ac]: val } },
      }));
    }
    setBusy(true);
    const res = await fetch('/api/evaluate', { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) setErr(d.error || `Request failed (${res.status})`);
    else if (d.apiKey) { setApiKey(d.apiKey); await sync(); }
    else if (d.tenant) applyPayload(d);
    else await sync();
    setBusy(false);
  };

  if (!ready) return <div className="min-h-screen bg-[#050811]" />;
  if (!session) return <AuthScreen onAuth={setSession} />;
  if (needsWs) return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); call('POST', { workspaceMode: true, name: wsName }); }} className="w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl p-8 space-y-4">
        <div className="flex justify-between items-center"><h2 className="text-lg font-bold">Name Your Agency Workspace</h2><button type="button" onClick={signOut} className="text-xs text-slate-400 hover:text-white">Sign Out</button></div>
        <p className="text-xs text-slate-400">Signed in as <b>{session.email}</b></p>
        {err && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">{err}</p>}
        <input required value={wsName} onChange={(e) => setWsName(e.target.value)} placeholder="e.g. Acme AI Agency" className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs" />
        <button disabled={busy} className="w-full bg-emerald-600 py-2.5 rounded-lg text-xs font-semibold">{busy ? 'Creating...' : 'Create Private Workspace'}</button>
      </form>
    </div>
  );

  const pending = data.logs.filter((l) => l.approvalStatus === 'PENDING');
  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex font-sans">
      <Sidebar currentTab={tab} setCurrentTab={setTab} pendingCount={pending.length} />
      <main className="flex-1 p-8 space-y-6 overflow-y-auto">
        <header className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div><h1 className="text-xl font-bold">AI Agent Governance</h1><p className="text-xs text-slate-400">{data.tenant} • {session.email}</p></div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">API ENFORCEMENT • AUDIT ACTIVE</span>
            <button onClick={signOut} className="text-xs bg-slate-800 px-3 py-1.5 rounded-lg">Sign Out</button>
          </div>
        </header>
        {err && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">{err}</div>}
        {apiKey && <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 flex justify-between text-xs font-mono"><span>Save API key: <b>{apiKey}</b></span><button onClick={() => setApiKey(null)}>Dismiss</button></div>}
        {tab === 'dashboard' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              {[['Agents', data.agents.length], ['Events', data.logs.length], ['Blocked', data.logs.filter((l) => l.decision === 'BLOCK').length], ['Pending', pending.length]].map(([k, v]) => (
                <div key={String(k)} className="bg-[#0d1424] border border-slate-800 rounded-xl p-4"><p className="text-xs text-slate-400">{k}</p><p className="text-2xl font-bold mt-1">{v}</p></div>
              ))}
            </div>
            <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-4 flex gap-3">
              <input value={simAgent} onChange={(e) => setSimAgent(e.target.value)} placeholder="Agent name" className="bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs flex-1" />
              <input value={simAction} onChange={(e) => setSimAction(e.target.value)} placeholder="Action" className="bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs flex-[2]" />
              <button disabled={busy} onClick={() => call('POST', { agentName: simAgent, action: simAction })} className="bg-blue-600 disabled:opacity-50 px-4 py-2 rounded-lg text-xs font-semibold">{busy ? 'Evaluating...' : 'Evaluate & Save'}</button>
            </div>
            <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-4 space-y-2">
              {data.logs.slice(0, 8).map((l) => (
                <div key={l.id} className="flex justify-between bg-[#070b14] border border-slate-800 rounded-lg px-4 py-2 text-xs">
                  <span><b>{l.agentName}</b> → {l.action}</span><span className="font-mono font-bold text-blue-400">{l.decision}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {tab === 'agents' && (
          <div className="space-y-4">
            <form onSubmit={async (e) => { e.preventDefault(); await call('PATCH', { type: 'AGENT', name: newAgent }); setNewAgent(''); }} className="bg-[#0d1424] border border-slate-800 rounded-xl p-4 flex gap-3">
              <input required value={newAgent} onChange={(e) => setNewAgent(e.target.value)} placeholder="e.g. StripeRefundBot" className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              <button disabled={busy} className="bg-blue-600 disabled:opacity-50 px-4 py-2 rounded-lg text-xs font-semibold">{busy ? 'Registering...' : '+ Register Agent'}</button>
            </form>
            <div className="grid grid-cols-3 gap-4">{data.agents.map((a) => <div key={a.id} className="bg-[#0d1424] border border-slate-800 rounded-xl p-4"><h3 className="font-bold text-sm">{a.name}</h3><p className="text-xs text-slate-400">{a.description || 'Registered AI agent'}</p></div>)}</div>
          </div>
        )}
        {tab === 'permissions' && <Permissions agents={data.agents.map((a) => a.name)} actions={data.actions} matrix={data.matrix} onChange={(agent, action, val) => call('PATCH', { type: 'RULE', agent, action, val })} />}
        {tab === 'approvals' && <Approvals pending={pending} onDecide={(id, outcome) => call('PATCH', { type: 'APPROVAL', id, outcome })} />}
        {tab === 'audit' && <AuditHistory logs={data.logs} />}
        {tab === 'connect' && <ConnectAgent token={token} tenantName={data.tenant} keyPrefix={data.keyPrefix} onRotated={sync} />}
      </main>
    </div>
  );
}
