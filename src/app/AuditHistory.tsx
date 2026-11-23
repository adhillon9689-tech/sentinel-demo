"use client";
import React, { useState } from 'react';
import { AuditLogEntry } from './demo-data';

export default function AuditHistory({ logs }: { logs: AuditLogEntry[] }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL'>('ALL');
  const [newestFirst, setNewestFirst] = useState(true);
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const visibleLogs = logs
    .filter(l => (filter === 'ALL' || l.decision === filter))
    .filter(l => l.agentName.toLowerCase().includes(search.toLowerCase()) || l.id.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => newestFirst ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id));

  return (
    <div className="space-y-4">
      <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-4 flex flex-wrap gap-3 justify-between items-center">
        <input
          type="text"
          placeholder="Search by Agent or Event ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-[#0d1532] border border-[#1e294b] text-xs text-white rounded-lg px-3 py-2 w-64 outline-none focus:border-blue-500"
        />
        <div className="flex gap-2">
          {(['ALL', 'ALLOW', 'BLOCK', 'REQUIRE_APPROVAL'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-xs font-mono ${filter === f ? 'bg-blue-600 text-white' : 'bg-[#0d1532] text-slate-400 border border-[#1e294b]'}`}>{f}</button>
          ))}
          <button onClick={() => setNewestFirst(!newestFirst)} className="px-3 py-1.5 rounded-lg text-xs font-mono bg-[#111c44] text-blue-400 border border-blue-500/30">
            {newestFirst ? '↓ Newest' : '↑ Oldest'}
          </button>
        </div>
      </div>

      {selected && (
        <div className="bg-[#0d1532] border border-blue-500/40 rounded-xl p-5 flex justify-between items-start">
          <div className="space-y-1 text-xs">
            <p className="font-mono text-blue-400 font-bold">EVENT DETAILS • {selected.id}</p>
            <p className="text-white text-sm font-bold">{selected.agentName} — <span className="text-slate-300 font-normal">{selected.action}</span></p>
            <p className="text-slate-400">Reason: {selected.reason}</p>
            <p className="text-slate-400 font-mono">Decision: <strong className="text-white">{selected.decision}</strong> | Approval: <strong className="text-amber-400">{selected.approvalStatus || 'N/A'}</strong> | Time: {selected.timestamp}</p>
          </div>
          <button onClick={() => setSelected(null)} className="text-xs text-slate-400 hover:text-white font-mono">✕ CLOSE</button>
        </div>
      )}

      <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-5">
        <p className="text-[11px] text-slate-500 font-mono mb-3">💡 Click any row to inspect full event details</p>
        <table className="w-full text-left text-xs border-collapse">
          <thead><tr className="border-b border-[#1e294b] text-slate-400 font-mono"><th className="p-2">ID</th><th className="p-2">AGENT</th><th className="p-2">ACTION</th><th className="p-2">DECISION</th><th className="p-2">APPROVAL</th><th className="p-2 text-right">TIME</th></tr></thead>
          <tbody>
            {visibleLogs.map((log) => (
              <tr key={log.id} onClick={() => setSelected(log)} className="border-b border-[#1e294b]/30 hover:bg-[#111c44]/40 cursor-pointer">
                <td className="p-2 font-mono text-blue-400">{log.id}</td>
                <td className="p-2 font-medium text-white">{log.agentName}</td>
                <td className="p-2 text-slate-300">{log.action}</td>
                <td className="p-2"><span className={`px-2 py-0.5 rounded font-mono ${log.decision === 'ALLOW' ? 'bg-green-500/10 text-green-400' : log.decision === 'BLOCK' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'}`}>{log.decision}</span></td>
                <td className="p-2 font-mono text-slate-400">{log.approvalStatus || '—'}</td>
                <td className="p-2 text-right text-slate-500 font-mono">{log.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
