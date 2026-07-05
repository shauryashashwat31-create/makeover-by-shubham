import { createClient } from '@supabase/supabase-js';

// Accept both prefixes so the app works whether env vars are named
// REACT_APP_* (Create React App / Vercel default for CRA) or EXPO_PUBLIC_*
// (if user accidentally used the Expo prefix on Vercel).
const url =
  process.env.REACT_APP_SUPABASE_URL ||
  process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon =
  process.env.REACT_APP_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigError =
  !url || !anon
    ? 'Missing Supabase env vars. On Vercel add REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY (this is a Create-React-App project, so the EXPO_PUBLIC_ prefix will not work) and redeploy.'
    : null;

// Fall back to safe placeholder values so createClient never throws at
// module-load time — the app will render a config-error screen instead of
// white-screening. Real requests will fail with a Supabase auth error, which
// the UI already handles.
export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  anon || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      storageKey: 'mbs-auth',
      lock: (_name, _acquireTimeout, fn) => fn(),
    },
  }
);

// Ephemeral client used only when admin creates an employee auth user.
export const supabaseEphemeral = () =>
  createClient(
    url || 'https://placeholder.supabase.co',
    anon || 'placeholder-anon-key',
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: 'mbs-auth-ephemeral',
      },
    }
  );
