'use client';

const NAV = [
  { id: 'dashboard', label: 'Overview', icon: '◈' },
  { id: 'agents', label: 'Agent Registry', icon: '❖' },
  { id: 'permissions', label: 'Policy Matrix', icon: '⛨' },
  { id: 'approvals', label: 'Approval Queue', icon: '✓' },
  { id: 'audit', label: 'Audit Ledger', icon: '≡' },
  { id: 'connect', label: 'API & Integration', icon: '⌘' },
];

export default function Sidebar({ currentTab, setCurrentTab, pendingCount }: { currentTab: string; setCurrentTab: (t: string) => void; pendingCount: number }) {
  return (
    <aside className="w-64 bg-white/80 backdrop-blur-xl border-r border-slate-200/80 p-5 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-sm">S</div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 tracking-tight text-sm">Sentinel</span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">v1.0</span>
            </div>
            <p className="text-[11px] text-slate-400">Agent Control Plane</p>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV.map((item) => {
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 ${
                  active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="text-sm opacity-80">{item.icon}</span>
                  {item.label}
                </span>
                {item.id === 'approvals' && pendingCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${active ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'}`}>
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-[11px] text-slate-500 space-y-1">
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Workspace Isolated
        </div>
        <p className="text-[10px] text-slate-400">SHA-256 Keys • Append-Only Log</p>
      </div>
    </aside>
  );
}
