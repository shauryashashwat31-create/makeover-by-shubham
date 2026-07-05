import { createClient } from '@supabase/supabase-js';

const url = process.env.REACT_APP_SUPABASE_URL;
const anon = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabase = createClient(url, anon, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: window.localStorage,
    storageKey: 'mbs-auth',
    lock: (_name, _acquireTimeout, fn) => fn(),
  },
});

// Ephemeral client used only when admin creates an employee auth user.
// It doesn't persist session so the admin remains signed in.
export const supabaseEphemeral = () =>
  createClient(url, anon, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'mbs-auth-ephemeral',
    },
  });
