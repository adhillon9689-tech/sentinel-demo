'use client';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  pendingCount: number;
}

export default function Sidebar({ currentTab, setCurrentTab, pendingCount }: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'Security Dashboard', icon: '📊' },
    { id: 'agents', label: 'Agent Registry', icon: '🤖' },
    { id: 'permissions', label: 'Permission Rules', icon: '🔑' },
    { id: 'approvals', label: 'Approval Centre', icon: '⏳', badge: pendingCount },
    { id: 'audit', label: 'Audit History', icon: '📜' },
    { id: 'connect', label: 'Connect Agent', icon: '🔌' },
  ];

  return (
    <aside className="w-64 bg-[#070b14] border-r border-slate-800/80 flex flex-col justify-between p-5 shrink-0">
      <div>
        <div className="flex items-center gap-2.5 px-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
            🛡️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-wider text-white text-sm">SENTINEL</span>
              <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                v0.3
              </span>
            </div>
            <p className="text-[11px] text-slate-400">AI Governance Control Plane</p>
          </div>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800/80 text-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Tenant Isolation</span>
          <span className="text-emerald-400 font-mono font-semibold">RLS ACTIVE</span>
        </div>
        <div className="text-[11px] text-slate-500">Postgres + SHA-256 Auth</div>
      </div>
    </aside>
  );
}
