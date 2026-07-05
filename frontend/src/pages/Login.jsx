import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../lib/auth';

export default function Login() {
  const { signIn, session, profile, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  if (!loading && session && profile) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/employee'} replace />;
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      toast.success('Welcome back');
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Invalid credentials');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Visual */}
      <div className="relative hidden lg:block">
        <img
          src="https://images.pexels.com/photos/13068377/pexels-photo-13068377.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt="Salon"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <div className="tracker !text-white/70 mb-3">Est. Premium Salon</div>
          <h1 className="font-display text-5xl leading-tight text-white">
            The craft of<br /><em className="text-primary not-italic" style={{ color: '#d9b972' }}>beautiful details.</em>
          </h1>
          <p className="mt-4 max-w-sm text-white/80 text-sm">
            Manage bills, staff and reports — with the elegance your salon deserves.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-sm">
          <div className="mb-10">
            <div className="tracker mb-2">Sign In</div>
            <h2 className="font-display text-4xl">
              Makeover <span className="italic text-primary">by Shubham</span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Access your salon dashboard.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="tracker mb-2 block">Email</label>
              <input
                data-testid="login-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-b border-border bg-transparent py-2.5 focus:outline-none focus:border-primary transition-colors"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="tracker mb-2 block">Password</label>
              <div className="relative">
                <input
                  data-testid="login-password-input"
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border-b border-border bg-transparent py-2.5 pr-9 focus:outline-none focus:border-primary transition-colors"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((s) => !s)}
                  className="absolute right-0 top-2 text-muted-foreground"
                  data-testid="toggle-password-visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              data-testid="login-submit-button"
              className="group w-full mt-4 flex items-center justify-center gap-2 bg-foreground text-background py-3 rounded-sm hover:bg-primary transition-colors disabled:opacity-60"
            >
              <span>{busy ? 'Signing in…' : 'Sign in'}</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </form>

          <p className="mt-10 text-xs text-muted-foreground">
            Employees receive credentials from the salon admin. Contact your admin for access.
          </p>
        </div>
      </div>
    </div>
  );
}
