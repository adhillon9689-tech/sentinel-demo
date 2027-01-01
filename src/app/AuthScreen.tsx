'use client';
import { useState } from 'react';

export default function AuthScreen({ onAuth }: { onAuth: (session: { access_token: string; email: string }) => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authMode: true, email, password, isSignUp }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok || !d.session) return setErr(d.error || 'Authentication failed');
    const session = { access_token: d.session.access_token, email: d.session.user?.email || email };
    localStorage.setItem('sentinel_session', JSON.stringify(session));
    onAuth(session);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-4 font-sans antialiased">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-sm">S</div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 tracking-tight text-sm">Sentinel</span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">v1.0</span>
            </div>
            <p className="text-[11px] text-slate-500">AI Agent Control Plane</p>
          </div>
        </div>

        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            {isSignUp ? 'Create your agency workspace' : 'Sign in to Sentinel'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isSignUp ? 'Set up runtime guardrails and approval queues for your agents.' : 'Enter your workspace credentials to continue.'}
          </p>
        </div>

        {err && <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">{err}</p>}

        <div className="space-y-3">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="founder@agency.co.uk" className="w-full bg-slate-50 border border-slate-200 focus:border-slate-900 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none transition-all" />
          <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min. 6 characters)" className="w-full bg-slate-50 border border-slate-200 focus:border-slate-900 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none transition-all" />
        </div>

        <button disabled={busy} className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50 text-white py-2.5 rounded-xl text-xs font-medium transition-all">
          {busy ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
        </button>

        <p className="text-center text-xs text-slate-500">
          {isSignUp ? 'Already have an account?' : 'Need a workspace?'}{' '}
          <button type="button" onClick={() => { setIsSignUp(!isSignUp); setErr(null); }} className="font-medium text-slate-900 hover:underline">
            {isSignUp ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </form>
    </div>
  );
}
