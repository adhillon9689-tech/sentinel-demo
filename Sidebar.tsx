"use client";
import React from 'react';

export type TabType = 'dashboard' | 'agents' | 'permissions' | 'approvals' | 'audit' | 'connect';

export default function Sidebar({ currentTab, setCurrentTab, pendingCount }: { currentTab: TabType; setCurrentTab: (t: TabType) => void; pendingCount: number }) {
  return (
    <aside className="w-64 bg-[#0a1128] border-r border-[#1e294b] flex flex-col h-screen fixed left-0 top-0 p-5 z-50">
      <div className="pb-5 border-b border-[#1e294b] mb-6 flex items-center gap-3">
        <span className="text-xl font-bold tracking-wider text-white font-mono">🛡️ SENTINEL</span>
        <span className="text-[10px] font-mono bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded border border-blue-800">v0.2</span>
      </div>
      <nav className="space-y-1.5 flex-1">
        <button onClick={() => setCurrentTab('dashboard')} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium ${currentTab === 'dashboard' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-[#111c44]'}`}>📊 Security Dashboard</button>
        <button onClick={() => setCurrentTab('agents')} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium ${currentTab === 'agents' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-[#111c44]'}`}>🤖 Agent Registry</button>
        <button onClick={() => setCurrentTab('permissions')} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium ${currentTab === 'permissions' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-[#111c44]'}`}>🔑 Permission Rules</button>
        <button onClick={() => setCurrentTab('approvals')} className={`w-full flex justify-between items-center px-4 py-3 rounded-lg text-sm font-medium ${currentTab === 'approvals' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-[#111c44]'}`}>
          <span>⏳ Approval Centre</span>
          {pendingCount > 0 && <span className="bg-amber-500/20 text-amber-400 border border-amber-500/40 text-xs font-mono px-2 py-0.5 rounded-full">{pendingCount}</span>}
        </button>
        <button onClick={() => setCurrentTab('audit')} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium ${currentTab === 'audit' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-[#111c44]'}`}>📜 Audit History</button>
        <button onClick={() => setCurrentTab('connect')} className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium ${currentTab === 'connect' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-[#111c44]'}`}>🔌 Connect Agent</button>
      </nav>
      <div className="bg-[#111c44] p-3 rounded-lg border border-[#1e294b] text-[11px] text-slate-400">
        <p className="text-amber-400 font-bold mb-1 font-mono">⚠️ SANDBOX MODE</p>
        Live API demo environment.
      </div>
    </aside>
  );
}
