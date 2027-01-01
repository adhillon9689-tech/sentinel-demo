'use client';
import { useState } from 'react';

type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';

export default function Permissions({
  agents,
  actions,
  matrix,
  onChange,
}: {
  agents: string[];
  actions: string[];
  matrix: Record<string, Record<string, Decision>>;
  onChange: (agent: string, action: string, val: Decision) => Promise<void> | void;
}) {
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
      <form onSubmit={handleAdd} className="bg-[#0d1424] border border-slate-800 rounded-xl p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-[11px] text-slate-400 mb-1">Agent Name</label>
          <input list="ag-list" value={newAgent} onChange={(e) => setNewAgent(e.target.value)} placeholder={sortedAgents[0] || 'StripeRefundBot'} className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" />
          <datalist id="ag-list">{sortedAgents.map((ag) => <option key={ag} value={ag} />)}</datalist>
        </div>
        <div className="flex-[2] min-w-[200px]">
          <label className="block text-[11px] text-slate-400 mb-1">Action Name</label>
          <input required value={newAction} onChange={(e) => setNewAction(e.target.value)} placeholder="e.g. Issue Stripe refund over £50" className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Rule</label>
          <select value={newDecision} onChange={(e) => setNewDecision(e.target.value as Decision)} className="bg-[#070b14] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white">
            <option value="ALLOW">ALLOW</option>
            <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
            <option value="BLOCK">BLOCK</option>
          </select>
        </div>
        <button disabled={saving} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 rounded-lg text-xs font-semibold text-white">
          {saving ? 'Adding...' : '+ Add Action Rule'}
        </button>
      </form>

      <div className="bg-[#0d1424] border border-slate-800 rounded-xl p-6 overflow-x-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-white">Policy Matrix</h2>
          <span className="text-[11px] text-slate-400">Unlisted actions are blocked by default</span>
        </div>
        {!sortedAgents.length || !sortedActions.length ? (
          <p className="text-xs text-slate-400">No rules yet. Add your first rule above.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3 pr-4">Action</th>
                {sortedAgents.map((ag) => <th key={ag} className="pb-3 px-2">{ag}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {sortedActions.map((act) => (
                <tr key={act}>
                  <td className="py-3 pr-4 font-medium text-slate-200">{act}</td>
                  {sortedAgents.map((ag) => {
                    const val = matrix[ag]?.[act] || 'BLOCK';
                    return (
                      <td key={`${ag}-${act}`} className="py-3 px-2">
                        <select
                          value={val}
                          onChange={(e) => onChange(ag, act, e.target.value as Decision)}
                          className={`bg-[#070b14] border rounded px-2.5 py-1.5 font-mono text-xs ${
                            val === 'ALLOW' ? 'border-emerald-500/40 text-emerald-400' : val === 'REQUIRE_APPROVAL' ? 'border-amber-500/40 text-amber-400' : 'border-red-500/40 text-red-400'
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
