import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import type { AnonymousIdentity, Profile, AuthConfig } from '@/types';

interface AuthContextType {
  profile: Profile | null;
  identity: AnonymousIdentity | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  register: (department: string, academicYear: string) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  config: AuthConfig | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [identity, setIdentity] = useState<AnonymousIdentity | null>(null);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    void loadConfig();
    void refresh();

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setProfile(null);
        setIdentity(null);
        setIsLoading(false);
        return;
      }
      if (session?.user) {
        void refresh();
      }
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const loadConfig = useCallback(async () => {
    try {
      const [deptsRes, yearsRes] = await Promise.all([
        supabase.from('departments').select('name').order('name'),
        supabase.from('academic_years').select('name').order('level'),
      ]);
      setConfig({
        departments: deptsRes.data?.map((d) => d.name) || [],
        academic_years: yearsRes.data?.map((y) => y.name) || [],
      });
    } catch (err) {
      console.error('Failed to load config:', err);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setProfile(null);
        setIdentity(null);
        return;
      }

      // Fetch profile
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      setProfile(prof || null);

      // Fetch anonymous identity
      const { data: ident } = await supabase
        .from('anonymous_identities')
        .select('*, character:characters(*)')
        .eq('user_id', user.id)
        .single();
      setIdentity(ident || null);
    } catch (err) {
      console.error('Refresh error:', err);
      setProfile(null);
      setIdentity(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(
    async (department: string, academicYear: string) => {
      try {
        // Create an anonymous auth user (sign-in with a generated email)
        const anonEmail = `anon-${crypto.randomUUID()}@campusverse.internal`;
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: anonEmail,
          password: crypto.randomUUID(),
        });

        if (authError) throw authError;
        if (!authData.user) throw new Error('Failed to create auth user');

        // Create profile
        const { error: profileError } = await supabase.from('profiles').insert({
          id: authData.user.id,
          email: anonEmail,
          is_admin: false,
        });
        if (profileError) throw profileError;

        // Assign character via Edge Function
        const { data, error: fnError } = await supabase.functions.invoke(
          'assign-character',
          {
            body: { user_id: authData.user.id, department, academic_year: academicYear },
          }
        );

        if (fnError) throw fnError;
        if (!data?.identity) throw new Error('Character assignment failed');

        // Set the new identity locally
        setIdentity({
          ...data.identity,
          character: data.identity.character as any,
        } as AnonymousIdentity);
        setProfile({ id: authData.user.id, email: anonEmail, is_admin: false } as Profile);
      } catch {
        // Fallback to local backend / mock identity for testing without Supabase
        const testUserId = crypto.randomUUID();
        try {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          const res = await fetch(`${apiUrl}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ department, academicYear }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.identity) {
              setIdentity(data.identity as AnonymousIdentity);
              setProfile({ id: data.user?.id || testUserId, email: 'test@campusverse.local', is_admin: false } as Profile);
              return;
            }
          }
        } catch {
          // ignore and use local mock
        }

        const mockIdentity = {
          id: crypto.randomUUID(),
          user_id: testUserId,
          department,
          academic_year: academicYear,
          is_active: true,
          character: {
            id: 'guardian',
            name: 'Guardian',
            displayName: 'The Guardian',
            avatarUrl: '/avatars/guardian.svg',
          },
        } as unknown as AnonymousIdentity;
        setIdentity(mockIdentity);
        setProfile({ id: testUserId, email: 'test@campusverse.local', is_admin: false } as Profile);
      }
    },
    []
  );

  const signIn = useCallback(async () => {
    // Re-hydrate existing session (Supabase handles this automatically via onAuthStateChange)
    void refresh();
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (identity) {
        await supabase
          .from('anonymous_identities')
          .update({ connection_count: 0, is_active: false, last_active_at: new Date().toISOString() })
          .eq('id', identity.id);
      }
    } catch {
      // ignore
    }
    await supabase.auth.signOut();
    setProfile(null);
    setIdentity(null);
  }, [identity]);

  const value = {
    profile,
    identity,
    isLoading,
    isAuthenticated: !!profile,
    isAdmin: profile?.is_admin === true,
    config,
    register,
    signIn,
    signOut,
    refresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
