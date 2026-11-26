"use client";
import React from 'react';
import { AuditLogEntry } from './demo-data';

export default function Approvals({ pending, onDecide }: { pending: AuditLogEntry[], onDecide: (id: string, out: 'APPROVED' | 'REJECTED') => void }) {
  if (pending.length === 0) return <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-8 text-center text-slate-400 text-sm">✅ All caught up! No pending actions.</div>;
  return (
    <div className="space-y-4">
      {pending.map((log) => (
        <div key={log.id} className="bg-[#0a1128] border border-amber-500/30 rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded mr-2">{log.id}</span>
            <strong className="text-white">{log.agentName}</strong>
            <p className="text-sm text-blue-400 mt-1">{log.action}</p>
            <p className="text-xs text-slate-400">{log.reason}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => onDecide(log.id, 'APPROVED')} className="bg-green-600 hover:bg-green-500 text-white text-xs font-mono px-4 py-2 rounded-lg">✓ APPROVE</button>
            <button onClick={() => onDecide(log.id, 'REJECTED')} className="bg-red-600 hover:bg-red-500 text-white text-xs font-mono px-4 py-2 rounded-lg">✕ REJECT</button>
          </div>
        </div>
      ))}
    </div>
  );
}
