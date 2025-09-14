import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
  });

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setAuthState({
          user: session?.user ?? null,
          session: session,
          loading: false,
        });
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthState({
        user: session?.user ?? null,
        session: session,
        loading: false,
      });
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, userData?: { full_name?: string; username?: string; college?: string; major?: string; batch?: string; gender?: string }) => {
    const redirectUrl = `${window.location.origin}/`;
    
    console.log('Starting signup process for ConnectX:', email);
    console.log('Redirect URL:', redirectUrl);
    console.log('User data:', userData);
    
    try {
      // Map frontend fields to backend fields
      const mappedUserData = {
        full_name: userData?.full_name,
        username: userData?.username,
        // Map college to both college and college_name for compatibility
        college: userData?.college,
        college_name: userData?.college,
        // Map major to both major and department for compatibility
        major: userData?.major,
        department: userData?.major,
        // Map batch to both batch and year_of_study for compatibility
        batch: userData?.batch,
        year_of_study: userData?.batch ? parseInt(userData.batch) : 1,
        gender: userData?.gender,
        app_name: 'ConnectX',
        app_description: 'Campus Social Network',
        welcome_message: `Welcome to ConnectX! Please confirm your email to start connecting with your campus community.`
      };
      
      // Ensure password is properly included
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password, // Make sure password is passed correctly
        options: {
          emailRedirectTo: redirectUrl,
          data: mappedUserData
        }
      });
      
      console.log('ConnectX signup response:', { 
        success: !error,
        hasUser: !!data?.user,
        hasSession: !!data?.session,
        error: error?.message 
      });
      
      if (data?.user && !data?.session) {
        console.log('ConnectX user created successfully, email confirmation may be required');
        console.log('User ID:', data.user.id);
        console.log('Email confirmation status:', data.user.email_confirmed_at);
      }
      
      return { error };
    } catch (err) {
      console.error('ConnectX signup error:', err);
      return { error: { message: 'ConnectX signup failed unexpectedly' } };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Starting signin for:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });
      
      console.log('Signin response:', {
        success: !error,
        hasSession: !!data?.session,
        hasUser: !!data?.user,
        error: error?.message
      });
      
      if (data?.session && data?.user) {
        console.log('Signin successful, session created');
        // Session will be automatically handled by onAuthStateChange
      }
      
      return { error };
    } catch (err) {
      console.error('Signin exception:', err);
      return { error: { message: 'Sign in failed unexpectedly' } };
    }
  };

  const signOut = async () => {
    try {
      // Set loading state during signout
      setAuthState(prev => ({ ...prev, loading: true }));
      
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        // Reset loading state on error
        setAuthState(prev => ({ ...prev, loading: false }));
        return { error };
      }
      
      // Clear local state on successful signout
      setAuthState({
        user: null,
        session: null,
        loading: false,
      });
      
      return { error: null };
    } catch (err) {
      // Handle any unexpected errors
      setAuthState({
        user: null,
        session: null,
        loading: false,
      });
      return { error: { message: 'Sign out failed' } };
    }
  };

  return {
    ...authState,
    signUp,
    signIn,
    signOut,
  };
};