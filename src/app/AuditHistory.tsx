'use client';
import { AuditLogEntry } from './demo-data';

export default function AuditHistory({ logs }: { logs: AuditLogEntry[] }) {
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-semibold text-slate-900 text-sm">Append-Only Audit Ledger</h2>
          <p className="text-xs text-slate-500 mt-0.5">Immutable record of agent evaluations and supervisor decisions</p>
        </div>
        <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
          {logs.length} Events
        </span>
      </div>

      {logs.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No audit events recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-medium">
                <th className="pb-3 pr-3">Event ID</th>
                <th className="pb-3 pr-3">Time</th>
                <th className="pb-3 pr-3">Agent</th>
                <th className="pb-3 pr-3">Action</th>
                <th className="pb-3 pr-3">Decision</th>
                <th className="pb-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => {
                const dec = String(l.decision);
                return (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pr-3 font-mono text-[11px] text-slate-500">{l.id}</td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-slate-500">{l.timestamp}</td>
                    <td className="py-3 pr-3 font-semibold text-slate-900">{l.agentName}</td>
                    <td className="py-3 pr-3 text-slate-700">{l.action}</td>
                    <td className="py-3 pr-3">
                      <span
                        className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                          dec === 'ALLOW' || dec === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : dec === 'REQUIRE_APPROVAL'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {dec}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500">{l.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
