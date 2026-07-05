import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  Users,
  Scissors,
  Contact,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  User,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/billing', label: 'Billing', icon: Receipt },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/services', label: 'Services', icon: Scissors },
  { to: '/admin/customers', label: 'Customers', icon: Contact },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: SettingsIcon },
];

const employeeNav = [
  { to: '/employee', label: 'Dashboard', icon: LayoutDashboard, end: true },
];

export default function AppLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const nav = profile?.role === 'admin' ? adminNav : employeeNav;

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-white">
        <div className="px-6 py-8 border-b border-border">
          <div className="tracker">Salon</div>
          <div className="font-display text-2xl leading-tight mt-1">Makeover</div>
          <div className="font-display text-2xl leading-tight text-primary italic -mt-1">by Shubham</div>
        </div>
        <nav className="flex-1 px-3 py-6 space-y-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              data-testid={`nav-${n.label.toLowerCase()}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm transition-colors ${
                  isActive
                    ? 'bg-secondary text-foreground border-l-2 border-primary pl-[10px]'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                }`
              }
            >
              <n.icon strokeWidth={1.4} className="h-4 w-4" />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center">
              <User className="h-4 w-4 text-muted-foreground" strokeWidth={1.4} />
            </div>
            <div className="min-w-0">
              <div className="text-sm truncate">{profile?.full_name || profile?.email}</div>
              <div className="tracker !text-[10px]">{profile?.role}</div>
            </div>
          </div>
          <button
            data-testid="logout-button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-sm px-3 py-2 rounded-sm border border-border hover:bg-secondary transition-colors"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.4} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-30 glass border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="font-display text-lg">Makeover <span className="text-primary italic">by Shubham</span></div>
          <button
            data-testid="logout-button-mobile"
            onClick={handleLogout}
            className="text-sm text-muted-foreground flex items-center gap-1"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.4} /> Sign out
          </button>
        </div>
        <div className="flex overflow-x-auto px-2 pb-2 gap-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `whitespace-nowrap text-xs px-3 py-1.5 rounded-sm ${
                  isActive ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </div>
      </div>

      <main className="flex-1 min-w-0 lg:py-10 py-28 px-4 sm:px-8 lg:px-12">
        <Outlet />
      </main>
    </div>
  );
}
