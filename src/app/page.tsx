'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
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
  const ver = useRef(0), inflight = useRef(0);

  useEffect(() => { const s = localStorage.getItem('sentinel_session'); if (s) setSession(JSON.parse(s)); setReady(true); }, []);
  const token = session?.access_token || '';
  const signOut = () => { localStorage.removeItem('sentinel_session'); setSession(null); setNeedsWs(false); setErr(null); };

  const apply = useCallback((d: Record<string, unknown>) => {
    if (d.needsWorkspace) return setNeedsWs(true);
    if (!d.tenant) return;
    setNeedsWs(false); setData(d as typeof data);
    setSimAgent((p) => p || ((d.agents as AgentItem[])?.[0]?.name) || 'CustomerSupportBot');
    setSimAction((p) => p || ((d.actions as string[])?.[0]) || 'Send email broadcast to client list');
  }, []);

  const sync = useCallback(async () => {
    if (!token || inflight.current > 0) return;
    const v = ver.current;
    const res = await fetch('/api/evaluate', { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 401) return signOut();
    if (v !== ver.current || inflight.current > 0) return;
    const d = await res.json().catch(() => ({}));
    if (res.ok) apply(d);
  }, [token, apply]);

  useEffect(() => { sync(); const t = setInterval(sync, 5000); return () => clearInterval(t); }, [sync]);

  const call = async (method: string, body: Record<string, unknown>) => {
    setErr(null); ver.current += 1; inflight.current += 1;
    const v = ver.current;
    if (body.type === 'RULE') {
      const ag = String(body.agent), ac = String(body.action), val = body.val as Decision;
      setData((p) => ({ ...p, agents: p.agents.some((a) => a.name === ag) ? p.agents : [...p.agents, { id: ag, name: ag, description: '' }], actions: p.actions.includes(ac) ? p.actions : [...p.actions, ac], matrix: { ...p.matrix, [ag]: { ...(p.matrix[ag] || {}), [ac]: val } } }));
    } else if (body.type === 'AGENT') {
      const ag = String(body.name).trim();
      setData((p) => ({ ...p, agents: p.agents.some((a) => a.name === ag) ? p.agents : [...p.agents, { id: ag, name: ag, description: '' }] }));
    } else if (body.type === 'APPROVAL') {
    setData((p) => ({ ...p, logs: p.logs.map((l) => (l.id === body.id ? { ...l, approvalStatus: body.outcome as 'APPROVED' | 'REJECTED' } : l)) }));

    }
    setBusy(true);
    try {
      const res = await fetch('/api/evaluate', { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setErr(d.error || `Error ${res.status}`);
      else if (d.apiKey) setApiKey(d.apiKey);
      else if (d.tenant && v === ver.current) apply(d);
    } finally { inflight.current -= 1; setBusy(false); }
  };
  if (!ready) return <div className="min-h-screen bg-[#F8FAFC]" />;
  if (!session) return <AuthScreen onAuth={setSession} />;
  if (needsWs) return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); call('POST', { workspaceMode: true, name: wsName }); }} className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-4">
        <div className="flex justify-between"><h2 className="text-lg font-semibold">Name Your Workspace</h2><button type="button" onClick={signOut} className="text-xs text-slate-400">Sign Out</button></div>
        {err && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">{err}</p>}
        <input required value={wsName} onChange={(e) => setWsName(e.target.value)} placeholder="e.g. Acme AI Agency" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs outline-none" />
        <button disabled={busy} className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-xs font-medium">{busy ? 'Creating...' : 'Create Workspace'}</button>
      </form>
    </div>
  );

  const pending = data.logs.filter((l) => l.approvalStatus === 'PENDING');
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex font-sans antialiased">
      <Sidebar currentTab={tab} setCurrentTab={setTab} pendingCount={pending.length} />
      <main className="flex-1 p-8 space-y-6 overflow-y-auto">
        <header className="flex justify-between items-center border-b border-slate-200 pb-5">
          <div><h1 className="text-xl font-semibold">AI Agent Governance</h1><p className="text-xs text-slate-500">{data.tenant} • {session.email}</p></div>
          <div className="flex items-center gap-3"><span className="text-[11px] font-medium px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">API Enforcement Active</span><button onClick={signOut} className="text-xs bg-white border border-slate-200 px-3.5 py-1.5 rounded-xl">Sign Out</button></div>
        </header>
        {err && <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700">{err}</div>}
        {apiKey && <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex justify-between text-xs font-mono"><span>Save API key: <b>{apiKey}</b></span><button onClick={() => setApiKey(null)} className="underline">Dismiss</button></div>}
        {tab === 'dashboard' && (
          <div className="space-y-5">
            <div className="grid grid-cols-4 gap-4">{[['Agents', data.agents.length], ['Events', data.logs.length], ['Blocked', data.logs.filter((l) => l.decision === 'BLOCK').length], ['Pending', pending.length]].map(([k, v]) => <div key={String(k)} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><p className="text-xs text-slate-500">{k}</p><p className="text-2xl font-semibold mt-1">{v}</p></div>)}</div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex gap-3"><input value={simAgent} onChange={(e) => setSimAgent(e.target.value)} placeholder="Agent" className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs flex-1 outline-none" /><input value={simAction} onChange={(e) => setSimAction(e.target.value)} placeholder="Action" className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs flex-[2] outline-none" /><button disabled={busy} onClick={() => call('POST', { agentName: simAgent, action: simAction })} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-medium">{busy ? '...' : 'Test Evaluation'}</button></div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">{data.logs.slice(0, 8).map((l) => <div key={l.id} className="flex justify-between bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-xs"><span><b>{l.agentName}</b> → {l.action}</span><span className="font-mono font-semibold">{l.decision}</span></div>)}</div>
          </div>
        )}
        {tab === 'agents' && (
          <div className="space-y-5">
            <form onSubmit={async (e) => { e.preventDefault(); await call('PATCH', { type: 'AGENT', name: newAgent }); setNewAgent(''); }} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex gap-3"><input required value={newAgent} onChange={(e) => setNewAgent(e.target.value)} placeholder="e.g. StripeRefundBot" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs outline-none" /><button disabled={busy} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-medium">{busy ? '...' : '+ Register Agent'}</button></form>
            <div className="grid grid-cols-3 gap-4">{data.agents.map((a) => <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><h3 className="font-semibold text-sm">{a.name}</h3><p className="text-xs text-slate-500 mt-1">{a.description || 'Registered AI agent'}</p></div>)}</div>
          </div>
        )}
        {tab === 'permissions' && <Permissions agents={data.agents.map((a) => a.name)} actions={data.actions} matrix={data.matrix} onChange={(agent, action, val) => call('PATCH', { type: 'RULE', agent, action, val })} />}
        {tab === 'approvals' && <Approvals pending={pending} onDecide={(id, outcome) => call('PATCH', { type: 'APPROVAL', id, outcome })} />}
        {tab === 'audit' && <AuditHistory logs={data.logs} />}
        {tab === 'connect' && <ConnectAgent token={token} tenantName={data.tenant} keyPrefix={data.keyPrefix} onRotated={(p) => p && setData((prev) => ({ ...prev, keyPrefix: p }))} />}
      </main>
    </div>
  );
}
