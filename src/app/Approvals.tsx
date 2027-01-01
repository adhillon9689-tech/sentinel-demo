'use client';
import { AuditLogEntry } from './demo-data';

export default function Approvals({
  pending,
  onDecide,
}: {
  pending: AuditLogEntry[];
  onDecide: (id: string, outcome: 'APPROVED' | 'REJECTED') => void;
}) {
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-semibold text-slate-900 text-sm">Human Approval Queue</h2>
          <p className="text-xs text-slate-500 mt-0.5">Paused high-risk actions awaiting supervisor sign-off</p>
        </div>
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
          {pending.length} Pending
        </span>
      </div>

      {pending.length === 0 ? (
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-8 text-center">
          <p className="text-xs font-medium text-slate-700">All clear — no actions awaiting approval</p>
          <p className="text-[11px] text-slate-400 mt-1">Actions set to REQUIRE_APPROVAL in Policy Matrix will appear here.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pending.map((item) => (
            <div key={item.id} className="flex flex-wrap justify-between items-center gap-4 bg-slate-50/80 border border-slate-200/70 rounded-xl p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-xs text-slate-900">{item.agentName}</span>
                  <span className="text-[11px] font-mono text-slate-400">#{item.id} • {item.timestamp}</span>
                </div>
                <p className="text-xs text-slate-700 mt-1">{item.action}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{item.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onDecide(item.id, 'REJECTED')}
                  className="bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all"
                >
                  Reject
                </button>
                <button
                  onClick={() => onDecide(item.id, 'APPROVED')}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded-xl text-xs font-medium transition-all"
                >
                  Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
