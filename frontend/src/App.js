import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from './components/ui/sonner';
import { AuthProvider, useAuth } from './lib/auth';
import { supabaseConfigError } from './lib/supabase';

import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import Billing from './pages/Billing';
import Employees from './pages/Employees';
import Services from './pages/Services';
import Customers from './pages/Customers';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import InvoiceView from './pages/InvoiceView';
import AppLayout from './components/layout/AppLayout';

function RequireAuth({ children, role }) {
  const { session, profile, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <span className="tracker">Loading…</span>
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  if (!profile) return <Navigate to="/login" replace />;
  if (role && profile.role !== role) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/employee'} replace />;
  }
  return children;
}

function RootRedirect() {
  const { session, profile, loading } = useAuth();
  if (loading) return null;
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={profile?.role === 'admin' ? '/admin' : '/employee'} replace />;
}

export default function App() {
  if (supabaseConfigError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="luxe-card max-w-lg p-8" data-testid="config-error">
          <div className="tracker mb-2">Configuration required</div>
          <h1 className="font-display text-3xl mb-4">Supabase env vars missing</h1>
          <p className="text-sm text-muted-foreground mb-4">{supabaseConfigError}</p>
          <p className="text-xs text-muted-foreground">
            After adding the variables in Vercel → Settings → Environment Variables, redeploy the project.
          </p>
        </div>
      </div>
    );
  }
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />

          {/* Admin */}
          <Route
            element={
              <RequireAuth role="admin">
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/billing" element={<Billing />} />
            <Route path="/admin/employees" element={<Employees />} />
            <Route path="/admin/services" element={<Services />} />
            <Route path="/admin/customers" element={<Customers />} />
            <Route path="/admin/reports" element={<Reports />} />
            <Route path="/admin/settings" element={<Settings />} />
            <Route path="/admin/invoice/:id" element={<InvoiceView />} />
          </Route>

          {/* Employee */}
          <Route
            element={
              <RequireAuth role="employee">
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/employee" element={<EmployeeDashboard />} />
            <Route path="/employee/invoice/:id" element={<InvoiceView />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </AuthProvider>
  );
}
