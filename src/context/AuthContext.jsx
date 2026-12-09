import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = useCallback(async (authUser) => {
    if (!isSupabaseConfigured || !supabase || !authUser) {
      setProfile(null);
      setSavedAddresses([]);
      return null;
    }

    const [{ data: prof }, { data: addrs }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
      supabase
        .from('saved_addresses')
        .select('*')
        .eq('customer_id', authUser.id)
        .order('is_default', { ascending: false }),
    ]);

    const normalizedProfile = prof || {
      id: authUser.id,
      name: authUser.user_metadata?.name || '',
      email: authUser.email || '',
      phone: authUser.user_metadata?.phone || '',
      city: 'Berhampur',
      pincode: '',
      address: '',
      role: 'customer',
      is_active: true,
    };

    setProfile(normalizedProfile);
    setSavedAddresses(addrs || []);
    return normalizedProfile;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const currentSession = data?.session || null;
      setSession(currentSession);
      setUser(currentSession?.user || null);
      if (currentSession?.user) {
        await loadUserProfile(currentSession.user);
      }
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (nextSession?.user) {
        await loadUserProfile(nextSession.user);
      } else {
        setProfile(null);
        setSavedAddresses([]);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserProfile]);

  const signUp = async ({ name, email, phone, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase authentication is not configured yet. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
        ),
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          name: name.trim(),
          phone: phone.trim(),
        },
      },
    });
    return { data, error };
  };

  const signIn = async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase authentication is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.'
        ),
      };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (!error && data?.user) {
      await loadUserProfile(data.user);
    }
    return { data, error };
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    setSavedAddresses([]);
  };

  const sendPasswordReset = async (email, redirectPath = '/auth?mode=reset') => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error('Supabase authentication is not configured.') };
    }
    const cleanPath = redirectPath.startsWith('/') ? redirectPath : `/${redirectPath}`;
    return supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}${cleanPath}`,
    });
  };

  const updatePassword = async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error('Supabase authentication is not configured.') };
    }
    return supabase.auth.updateUser({ password: newPassword });
  };

  const updateProfile = async (updates) => {
    if (!isSupabaseConfigured || !supabase || !user) {
      return { error: new Error('Please sign in to update your profile.') };
    }
    const safeUpdates = {
      name: updates.name?.trim() || '',
      phone: updates.phone?.trim() || '',
      city: updates.city?.trim() || 'Berhampur',
      pincode: updates.pincode?.trim() || '',
      address: updates.address?.trim() || '',
    };
    const { data, error } = await supabase
      .from('profiles')
      .update(safeUpdates)
      .eq('id', user.id)
      .select()
      .single();

    if (!error && data) {
      setProfile(data);
    }
    return { data, error };
  };

  const addSavedAddress = async (addressPayload) => {
    if (!isSupabaseConfigured || !supabase || !user) {
      return { error: new Error('Sign in to save addresses to your account.') };
    }
    const { data, error } = await supabase
      .from('saved_addresses')
      .insert({
        customer_id: user.id,
        label: addressPayload.label || 'Home',
        full_address: addressPayload.full_address.trim(),
        city: addressPayload.city || 'Berhampur',
        pincode: addressPayload.pincode.trim(),
        landmark: addressPayload.landmark || '',
        is_default: Boolean(addressPayload.is_default),
      })
      .select()
      .single();
    if (!error && data) {
      setSavedAddresses((prev) => [data, ...prev]);
    }
    return { data, error };
  };

  const deleteSavedAddress = async (addressId) => {
    if (!isSupabaseConfigured || !supabase || !user) return { error: null };
    const { error } = await supabase
      .from('saved_addresses')
      .delete()
      .eq('id', addressId)
      .eq('customer_id', user.id);
    if (!error) {
      setSavedAddresses((prev) => prev.filter((a) => a.id !== addressId));
    }
    return { error };
  };

  const role = profile?.role || 'customer';
  const isAuthenticated = Boolean(user);
  const isAdmin = Boolean(user && role === 'admin' && profile?.is_active !== false);
  const isVendor = Boolean(user && role === 'vendor' && profile?.is_active !== false);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        savedAddresses,
        loading,
        role,
        isAuthenticated,
        isAdmin,
        isVendor,
        isSupabaseConfigured,
        signUp,
        signIn,
        signOut,
        sendPasswordReset,
        updatePassword,
        updateProfile,
        addSavedAddress,
        deleteSavedAddress,
        refreshProfile: () => loadUserProfile(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
