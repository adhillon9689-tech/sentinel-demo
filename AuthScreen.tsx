'use client';
import { useState } from 'react';

export default function AuthScreen({ onAuth }: { onAuth: (session: { access_token: string; email: string }) => void }) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authMode: true, email, password, isSignUp }),
    });
    const text = await res.text();
    let d: { error?: string; session?: { access_token: string; user?: { email?: string } } } = {};
    try { d = JSON.parse(text); } catch { setLoading(false); return setError(`HTTP ${res.status}: ${text.slice(0, 120)}`); }
    if (!res.ok || !d.session) { setLoading(false); return setError(d.error || 'Authentication failed'); }
    const sess = { access_token: d.session.access_token, email: d.session.user?.email || email };
    localStorage.setItem('sentinel_session', JSON.stringify(sess));
    onAuth(sess);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex items-center justify-center p-4 font-sans">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl p-8 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold">🛡️</div>
          <div>
            <h1 className="font-bold text-white tracking-wider text-sm">SENTINEL <span className="text-emerald-400 font-mono text-xs">v0.5</span></h1>
            <p className="text-xs text-slate-400">AI Agent Governance & Guardrails</p>
          </div>
        </div>
        <h2 className="text-lg font-bold text-white">{isSignUp ? 'Create your agency account' : 'Sign in to your workspace'}</h2>
        {error && <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3 break-all">{error}</p>}
        <div className="space-y-3">
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="founder@agency.co.uk" className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white" />
          <input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password (min 6 characters)" className="w-full bg-[#070b14] border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white" />
        </div>
        <button disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 py-2.5 rounded-lg text-xs font-semibold text-white transition">
          {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
        </button>
        <p className="text-xs text-center text-slate-400">
          {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}{' '}
          <button type="button" onClick={() => { setIsSignUp(!isSignUp); setError(null); }} className="text-blue-400 hover:underline font-semibold">
            {isSignUp ? 'Sign in' : 'Sign up free'}
          </button>
        </p>
      </form>
    </div>
  );
}
