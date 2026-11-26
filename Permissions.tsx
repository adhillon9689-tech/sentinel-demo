"use client";
import React from 'react';

export type PolicyDecision = 'ALLOW' | 'REQUIRE_APPROVAL' | 'BLOCK';
export type PermissionMatrix = Record<string, Record<string, PolicyDecision>>;

export default function Permissions({ matrix, onChange }: { matrix: PermissionMatrix; onChange: (agent: string, action: string, val: PolicyDecision) => void }) {
  const agents = Object.keys(matrix);
  const actions = ['Read approved FAQ document', 'Export all customer financial records', 'Send email broadcast to client list'];

  return (
    <div className="bg-[#0a1128] border border-[#1e294b] rounded-xl p-6">
      <h3 className="text-sm font-bold uppercase text-blue-400 mb-4 font-mono">🔑 Agent Permission Ruleset</h3>
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="border-b border-[#1e294b] text-slate-400 font-mono">
            <th className="p-3">ACTION CATEGORY</th>
            {agents.map(a => <th key={a} className="p-3">{a}</th>)}
          </tr>
        </thead>
        <tbody>
          {actions.map(act => (
            <tr key={act} className="border-b border-[#1e294b]/40">
              <td className="p-3 font-medium text-white">{act}</td>
              {agents.map(ag => (
                <td key={ag} className="p-3">
                  <select
                    value={matrix[ag][act]}
                    onChange={(e) => onChange(ag, act, e.target.value as PolicyDecision)}
                    className={`bg-[#0d1532] border border-[#1e294b] rounded p-1.5 font-mono text-xs outline-none ${
                      matrix[ag][act] === 'ALLOW' ? 'text-green-400' : matrix[ag][act] === 'BLOCK' ? 'text-red-400' : 'text-amber-400'
                    }`}
                  >
                    <option value="ALLOW">ALLOW</option>
                    <option value="REQUIRE_APPROVAL">REQUIRE_APPROVAL</option>
                    <option value="BLOCK">BLOCK</option>
                  </select>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
