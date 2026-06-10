import { useState } from 'react';
import { motion } from 'motion/react';
import { supabase } from '../../lib/supabase';

const MINI_NODES = [
  { id: 1, x: 200, y: 160, r: 38, label: 'Machine Learning', color: '#A855F7', phase: 0 },
  { id: 2, x: 380, y: 100, r: 22, label: 'Neural Networks', color: '#22C55E', phase: 1.2 },
  { id: 3, x: 460, y: 230, r: 18, label: 'Regression', color: '#22C55E', phase: 2.1 },
  { id: 4, x: 140, y: 300, r: 20, label: 'Statistics', color: '#A855F7', phase: 0.7 },
  { id: 5, x: 320, y: 320, r: 16, label: 'Probability', color: '#22C55E', phase: 1.8 },
  { id: 6, x: 500, y: 150, r: 25, label: 'ML.pdf', color: '#3B82F6', phase: 0.4, isDoc: true },
  { id: 7, x: 100, y: 180, r: 15, label: 'Research', color: '#22C55E', phase: 2.5 },
  { id: 8, x: 420, y: 360, r: 16, label: 'Deep Learning', color: '#F59E0B', phase: 1.1 },
  { id: 9, x: 260, y: 210, r: 14, label: 'Bayes', color: '#22C55E', phase: 0.9 },
];

const MINI_EDGES = [
  [1, 2], [1, 3], [1, 5], [2, 6], [1, 4], [4, 5], [5, 3], [3, 8], [2, 3], [7, 1], [9, 5],
];

export function LoginPage() {
  const [tab, setTab]                     = useState<'login' | 'signup'>('login');
  const [email, setEmail]                 = useState('');
  const [password, setPassword]           = useState('');
  const [name, setName]                   = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError]                 = useState('');
  const [success, setSuccess]             = useState('');
  const [loading, setLoading]             = useState(false);

  const friendlyError = (msg: string) => {
    if (msg.includes('rate limit') || msg.includes('email rate'))
      return 'Too many sign-up attempts. Wait a few minutes, or ask your admin to disable email confirmation in Supabase → Authentication → Email.';
    if (msg.includes('invalid login') || msg.includes('Invalid login'))
      return 'Incorrect email or password.';
    if (msg.includes('Email not confirmed'))
      return 'Please confirm your email first — check your inbox for the confirmation link.';
    if (msg.includes('already registered') || msg.includes('User already registered'))
      return 'An account with this email already exists. Try signing in instead.';
    return msg;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (tab === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      if (tab === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const res = await fetch('http://localhost:8000/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Signup failed');
        // Set session directly — no email confirmation needed
        await supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
        });
        return;
      }
    } catch (err: unknown) {
      setError(friendlyError(err instanceof Error ? err.message : 'Authentication failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
  };

  return (
    <div className="min-h-screen flex" style={{ background: '#0B1020', fontFamily: 'Inter, sans-serif' }}>
      {/* Left side */}
      <div className="flex-1 relative flex flex-col items-center justify-center overflow-hidden p-12">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: '#A855F7' }} />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 rounded-full opacity-8 blur-3xl" style={{ background: '#3B82F6' }} />

        <div className="relative w-full max-w-[580px] h-[420px] mb-8">
          <svg className="w-full h-full" viewBox="0 0 580 420">
            {MINI_EDGES.map(([a, b], i) => {
              const nodeA = MINI_NODES.find(n => n.id === a)!;
              const nodeB = MINI_NODES.find(n => n.id === b)!;
              return <line key={i} x1={nodeA.x} y1={nodeA.y} x2={nodeB.x} y2={nodeB.y} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />;
            })}
            {MINI_NODES.map(node => (
              <motion.circle
                key={node.id}
                cx={node.x} cy={node.y} r={node.r}
                fill={node.color + '18'} stroke={node.color} strokeWidth="1.5"
                style={{ filter: `drop-shadow(0 0 ${node.r * 0.5}px ${node.color}90)` }}
                animate={{ cy: [node.y - 5, node.y + 5, node.y - 5], cx: [node.x - 2, node.x + 2, node.x - 2] }}
                transition={{ duration: 3.5 + node.phase, repeat: Infinity, ease: 'easeInOut', delay: node.phase * 0.25 }}
              />
            ))}
          </svg>
        </div>

        <div className="text-center relative z-10">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3B82F6, #A855F7)' }}>
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="3" fill="white" />
                <circle cx="4" cy="6" r="2" fill="white" opacity="0.7" />
                <circle cx="20" cy="6" r="2" fill="white" opacity="0.7" />
                <circle cx="4" cy="18" r="2" fill="white" opacity="0.7" />
                <circle cx="20" cy="18" r="2" fill="white" opacity="0.7" />
                <line x1="12" y1="12" x2="4" y2="6" stroke="white" strokeWidth="1.5" opacity="0.5" />
                <line x1="12" y1="12" x2="20" y2="6" stroke="white" strokeWidth="1.5" opacity="0.5" />
                <line x1="12" y1="12" x2="4" y2="18" stroke="white" strokeWidth="1.5" opacity="0.5" />
                <line x1="12" y1="12" x2="20" y2="18" stroke="white" strokeWidth="1.5" opacity="0.5" />
              </svg>
            </div>
            <h1 className="text-4xl font-bold tracking-tight" style={{ color: '#F5F7FA' }}>
              PROJECT <span style={{ color: '#3B82F6' }}>NEXUS</span>
            </h1>
          </div>
          <p className="text-lg mb-3" style={{ color: '#CBD5E1' }}>Visualize. Connect. Understand.</p>
          <p className="max-w-md text-sm leading-relaxed" style={{ color: '#CBD5E1', opacity: 0.7 }}>
            Transform disconnected academic resources into an intelligent, living knowledge network.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            {['Knowledge Graph', 'AI Assistant', 'Auto Summaries', 'Concept Extraction'].map(f => (
              <span key={f} className="px-3 py-1 rounded-full text-xs border" style={{ borderColor: 'rgba(255,255,255,0.12)', color: '#CBD5E1', background: 'rgba(255,255,255,0.04)' }}>
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right side - auth */}
      <div className="w-[460px] flex items-center justify-center p-8" style={{ background: 'rgba(17,24,39,0.5)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="w-full max-w-[380px]">
          <div className="text-center mb-8">
            <div className="text-2xl font-bold mb-1" style={{ color: '#F5F7FA' }}>Welcome back</div>
            <p className="text-sm" style={{ color: '#CBD5E1' }}>Sign in to your knowledge universe</p>
          </div>

          <div className="rounded-2xl p-7" style={{ background: 'rgba(21,27,46,0.8)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(20px)' }}>
            {/* Tabs */}
            <div className="flex rounded-xl p-1 mb-6" style={{ background: 'rgba(255,255,255,0.05)' }}>
              {(['login', 'signup'] as const).map(t => (
                <button key={t} onClick={() => { setTab(t); setError(''); setSuccess(''); }}
                  className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{
                    background: tab === t ? 'rgba(59,130,246,0.25)' : 'transparent',
                    color: tab === t ? '#60A5FA' : '#CBD5E1',
                    border: tab === t ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent',
                  }}>
                  {t === 'login' ? 'Sign In' : 'Sign Up'}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {tab === 'signup' && (
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: '#CBD5E1' }}>Full Name</label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Dr. Jane Smith"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none transition-all"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#F5F7FA' }}
                    onFocus={e => (e.target.style.borderColor = 'rgba(59,130,246,0.5)')}
                    onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')} />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: '#CBD5E1' }}>Email Address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="research@university.edu" required
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none transition-all"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#F5F7FA' }}
                  onFocus={e => (e.target.style.borderColor = 'rgba(59,130,246,0.5)')}
                  onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium" style={{ color: '#CBD5E1' }}>Password</label>
                </div>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none transition-all"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#F5F7FA' }}
                  onFocus={e => (e.target.style.borderColor = 'rgba(59,130,246,0.5)')}
                  onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')} />
              </div>

              {tab === 'signup' && (
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: '#CBD5E1' }}>Confirm Password</label>
                  <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#F5F7FA' }}
                    onFocus={e => (e.target.style.borderColor = 'rgba(59,130,246,0.5)')}
                    onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')} />
                </div>
              )}

              {success && (
                <div className="text-xs px-3 py-2.5 rounded-lg leading-relaxed" style={{
                  background: 'rgba(34,197,94,0.1)',
                  color: '#86EFAC',
                  border: '1px solid rgba(34,197,94,0.25)',
                }}>
                  {success}
                </div>
              )}
              {error && (
                <div className="text-xs px-3 py-2.5 rounded-lg leading-relaxed" style={{
                  background: 'rgba(239,68,68,0.1)',
                  color: '#FCA5A5',
                  border: '1px solid rgba(239,68,68,0.2)',
                }}>
                  {error}
                </div>
              )}

              <motion.button type="submit" disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white mt-1"
                style={{ background: loading ? 'rgba(59,130,246,0.5)' : 'linear-gradient(135deg, #3B82F6, #6366F1)', cursor: loading ? 'not-allowed' : 'pointer' }}
                whileHover={loading ? {} : { scale: 1.02, boxShadow: '0 0 24px rgba(59,130,246,0.4)' }}
                whileTap={loading ? {} : { scale: 0.98 }}>
                {loading ? 'Please wait…' : tab === 'login' ? 'Enter Nexus' : 'Create Account'}
              </motion.button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <span className="text-xs" style={{ color: '#CBD5E1', opacity: 0.5 }}>or continue with</span>
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {([
                { label: 'Google', provider: 'google' as const, icon: 'G', color: '#EA4335' },
                { label: 'GitHub', provider: 'github' as const, icon: '⌥', color: '#CBD5E1' },
              ]).map(p => (
                <button key={p.label} onClick={() => handleOAuth(p.provider)}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#CBD5E1' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.09)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}>
                  <span style={{ color: p.color, fontWeight: 700 }}>{p.icon}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs mt-5" style={{ color: '#CBD5E1', opacity: 0.4 }}>
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
