import { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { LoginPage } from './components/LoginPage';
import { Dashboard } from './components/Dashboard';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div style={{ background: '#0B1020', minHeight: '100vh' }} />;
  }

  if (!session) {
    return <LoginPage />;
  }

  return (
    <Dashboard
      onLogout={() => supabase.auth.signOut()}
      userEmail={session.user.email ?? ''}
      userName={session.user.user_metadata?.full_name ?? ''}
    />
  );
}
