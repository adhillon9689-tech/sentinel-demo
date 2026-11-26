"use client";
import React, { useState, useEffect } from 'react';
import Sidebar, { TabType } from './Sidebar';
import Approvals from './Approvals';
import AuditHistory from './AuditHistory';
import ConnectAgent from './ConnectAgent';
import Permissions, { PermissionMatrix, PolicyDecision } from './Permissions';
import { MOCK_AGENTS, MOCK_AUDIT_LOGS, AuditLogEntry, Agent } from './demo-data';

const INITIAL_MATRIX: PermissionMatrix = {
  CustomerSupportBot: { 'Read approved FAQ document': 'ALLOW', 'Export all customer financial records': 'BLOCK', 'Send email broadcast to client list': 'REQUIRE_APPROVAL' },
  ResearchAssistant: { 'Read approved FAQ document': 'ALLOW', 'Export all customer financial records': 'BLOCK', 'Send email broadcast to client list': 'BLOCK' },
  OperationsAgent: { 'Read approved FAQ document': 'ALLOW', 'Export all customer financial records': 'REQUIRE_APPROVAL', 'Send email broadcast to client list': 'REQUIRE_APPROVAL' },
};

export default function Home() {
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [selectedAgent, setSelectedAgent] = useState('CustomerSupportBot');
  const [selectedAction, setSelectedAction] = useState('Read approved FAQ document');
  const [matrix, setMatrix] = useState<PermissionMatrix>(INITIAL_MATRIX);
  const [logs, setLogs] = useState<AuditLogEntry[]>(MOCK_AUDIT_LOGS);

  const syncState = async () => {
    const res = await fetch('/api/evaluate');
    if (res.ok) {
      const data = await res.json();
      setMatrix(data.matrix);
      setLogs(data.logs);
    }
  };

  useEffect(() => {
    syncState();
    const timer = setInterval(syncState, 2000);
    return () => clearInterval(timer);
  }, []);

  const pendingLogs = logs.filter(l => l.decision === 'REQUIRE_APPROVAL' && l.approvalStatus === 'PENDING');
  const stats = { agents: MOCK_AGENTS.length, evals: logs.length, blocked: logs.filter(l => l.decision === 'BLOCK').length, pending: pendingLogs.length };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/evaluate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ agentName: selectedAgent, action: selectedAction }) });
    syncState();
  };

  const handleApproval = async (id: string, outcome: 'APPROVED' | 'REJECTED') => {
    await fetch('/api/evaluate', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'APPROVAL', id, outcome }) });
    syncState();
  };

  const handlePermissionChange = async (agent: string, action: string, val: PolicyDecision) => {
    await fetch('/api/evaluate', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'RULE', agent, action, val }) });
    syncState();
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex">
      <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} pendingCount={stats.pending} />
      <main className="flex-1 pl-72 pr-8 py-8 min-w-0">
        <header className="mb-6 flex justify-between items-center border-b border-[#1e294b] pb-4">
          <h1 className="text-xl font-bold text-white uppercase">{currentTab}</h1>
          <div className="text-green-400 text-xs font-mono px-3 py-1 rounded-full border border-green-500/20 bg-green-500/5">● LIVE API SYNC ACTIVE</div>
        </header>

        {currentTab === 'dashboard' && (
          <div>
            <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-5 mb-6">
              <h3 className="text-xs font-bold uppercase text-blue-400 mb-3 font-mono">📡 Interception Simulator</h3>
              <form onSubmit={handleEvaluate} className="grid grid-cols-3 gap-4">
                <select value={selectedAgent} onChange={(e) => setSelectedAgent(e.target.value)} className="bg-[#0d1532] border border-[#1e294b] text-sm text-white rounded-lg p-2">
                  <option value="CustomerSupportBot">CustomerSupportBot</option><option value="ResearchAssistant">ResearchAssistant</option><option value="OperationsAgent">OperationsAgent</option>
                </select>
                <select value={selectedAction} onChange={(e) => setSelectedAction(e.target.value)} className="bg-[#0d1532] border border-[#1e294b] text-sm text-white rounded-lg p-2">
                  <option value="Read approved FAQ document">Read approved FAQ document</option><option value="Export all customer financial records">Export all customer financial records</option><option value="Send email broadcast to client list">Send email broadcast to client list</option>
                </select>
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-sm font-medium py-2 rounded-lg font-mono uppercase">Evaluate Policy</button>
              </form>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-6">
              {[{ l: 'Agents', v: stats.agents, c: 'text-blue-400' }, { l: 'Evaluations', v: stats.evals, c: 'text-indigo-400' }, { l: 'Blocked', v: stats.blocked, c: 'text-red-400' }, { l: 'Pending', v: stats.pending, c: 'text-amber-400' }].map((s, i) => (
                <div key={i} className="bg-[#0a1128] border border-[#1e294b] p-4 rounded-xl"><p className="text-xs text-slate-400 uppercase">{s.l}</p><p className={`text-xl font-bold mt-1 ${s.c}`}>{s.v}</p></div>
              ))}
            </div>

            <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-5">
              <table className="w-full text-left text-xs border-collapse">
                <thead><tr className="border-b border-[#1e294b] text-slate-400 font-mono"><th className="p-2">ID</th><th className="p-2">AGENT</th><th className="p-2">ACTION</th><th className="p-2">DECISION</th><th className="p-2">REASON</th><th className="p-2 text-right">TIME</th></tr></thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-[#1e294b]/30 hover:bg-[#111c44]/20">
                      <td className="p-2 font-mono text-blue-400">{log.id}</td><td className="p-2 font-medium text-white">{log.agentName}</td><td className="p-2 text-slate-300">{log.action}</td>
                      <td className="p-2"><span className={`px-2 py-0.5 rounded font-mono ${log.decision === 'ALLOW' ? 'bg-green-500/10 text-green-400' : log.decision === 'BLOCK' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'}`}>{log.decision}</span></td>
                      <td className="p-2 text-slate-400 max-w-xs truncate">{log.reason}</td><td className="p-2 text-right text-slate-500 font-mono">{log.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {currentTab === 'agents' && (
          <div className="grid grid-cols-3 gap-4">
            {MOCK_AGENTS.map((a: Agent) => (
              <div key={a.id} className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-5 border-t-2 border-t-blue-500">
                <div className="flex justify-between mb-2"><h3 className="font-bold text-white">{a.name}</h3><span className="text-xs text-green-400 font-mono">{a.status.toUpperCase()}</span></div>
                <p className="text-xs text-slate-400 mb-4">{a.description}</p>
                <div className="flex flex-wrap gap-1">{a.approvedCapabilities.map((c, i) => <span key={i} className="text-[10px] bg-[#111c44] px-2 py-0.5 rounded text-slate-300">{c}</span>)}</div>
              </div>
            ))}
          </div>
        )}

        {currentTab === 'permissions' && <Permissions matrix={matrix} onChange={handlePermissionChange} />}
        {currentTab === 'approvals' && <Approvals pending={pendingLogs} onDecide={handleApproval} />}
        {currentTab === 'audit' && <AuditHistory logs={logs} />}
        {currentTab === 'connect' && <ConnectAgent />}
      </main>
    </div>
  );
}
