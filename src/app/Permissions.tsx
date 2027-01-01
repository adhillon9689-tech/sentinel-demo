'use client';
import { useState } from 'react';

type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';

export default function Permissions({ agents, actions, matrix, onChange }: { agents: string[]; actions: string[]; matrix: Record<string, Record<string, Decision>>; onChange: (agent: string, action: string, val: Decision) => Promise<void> | void }) {
  const [newAgent, setNewAgent] = useState('');
  const [newAction, setNewAction] = useState('');
  const [newDecision, setNewDecision] = useState<Decision>('BLOCK');
  const [saving, setSaving] = useState(false);

  const sortedAgents = Array.from(new Set(agents.map((a) => a.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const sortedActions = Array.from(new Set(actions.map((a) => a.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ag = newAgent.trim() || sortedAgents[0] || 'CustomerSupportBot';
    const ac = newAction.trim();
    if (!ac || saving) return;
    setSaving(true);
    await onChange(ag, ac, newDecision);
    setNewAction('');
    setSaving(false);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Agent Name</label>
          <input list="ag-list" value={newAgent} onChange={(e) => setNewAgent(e.target.value)} placeholder={sortedAgents[0] || 'StripeRefundBot'} className="w-full bg-slate-50 border border-slate-200 focus:border-slate-900 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none transition-all" />
          <datalist id="ag-list">{sortedAgents.map((ag) => <option key={ag} value={ag} />)}</datalist>
        </div>
        <div className="flex-[2] min-w-[200px]">
          <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Action Name</label>
          <input required value={newAction} onChange={(e) => setNewAction(e.target.value)} placeholder="e.g. Issue Stripe refund over £50" className="w-full bg-slate-50 border border-slate-200 focus:border-slate-900 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none transition-all" />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Default Policy</label>
          <select value={newDecision} onChange={(e) => setNewDecision(e.target.value as Decision)} className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 outline-none">
            <option value="ALLOW">ALLOW</option>
            <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
            <option value="BLOCK">BLOCK</option>
          </select>
        </div>
        <button disabled={saving} className="bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50 px-4 py-2 rounded-xl text-xs font-medium text-white transition-all">
          {saving ? 'Adding...' : '+ Add Action Rule'}
        </button>
      </form>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm overflow-x-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-slate-900 text-sm">Policy Matrix</h2>
          <span className="text-[11px] text-slate-400">Unlisted actions are blocked by default</span>
        </div>
        {!sortedAgents.length || !sortedActions.length ? (
          <p className="text-xs text-slate-400">No rules yet. Add your first rule above.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-medium">
                <th className="pb-3 pr-4">Action</th>
                {sortedAgents.map((ag) => <th key={ag} className="pb-3 px-2 text-slate-700 font-semibold">{ag}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedActions.map((act) => (
                <tr key={act} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 pr-4 font-medium text-slate-800">{act}</td>
                  {sortedAgents.map((ag) => {
                    const val = matrix[ag]?.[act] || 'BLOCK';
                    return (
                      <td key={`${ag}-${act}`} className="py-3.5 px-2">
                        <select
                          value={val}
                          onChange={(e) => onChange(ag, act, e.target.value as Decision)}
                          className={`border rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold outline-none cursor-pointer transition-all ${
                            val === 'ALLOW'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : val === 'REQUIRE_APPROVAL'
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-rose-50 border-rose-200 text-rose-700'
                          }`}
                        >
                          <option value="ALLOW">ALLOW</option>
                          <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
                          <option value="BLOCK">BLOCK</option>
                        </select>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
