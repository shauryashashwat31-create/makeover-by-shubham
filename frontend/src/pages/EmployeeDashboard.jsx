import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { StatCard, PageHeader } from '../components/StatCard';
import { inr, fmtDateTime } from '../lib/format';
import { Link } from 'react-router-dom';

const startOfDay = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const startOfWeek = () => { const d = new Date(); d.setDate(d.getDate() - 6); d.setHours(0,0,0,0); return d; };
const startOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; };

export default function EmployeeDashboard() {
  const { user, profile } = useAuth();
  const [employee, setEmployee] = useState(null);
  const [items, setItems] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const { data: emp } = await supabase
        .from('employees')
        .select('*')
        .eq('profile_id', user.id)
        .maybeSingle();
      setEmployee(emp);
      if (emp) {
        const { data: it } = await supabase
          .from('bill_items')
          .select('*, bills(*)')
          .eq('employee_id', emp.id)
          .order('id', { ascending: false });
        setItems(it || []);
        // unique bills
        const map = new Map();
        (it || []).forEach((x) => x.bills && map.set(x.bills.id, x.bills));
        setBills([...map.values()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      }
      setLoading(false);
    })();
  }, [user]);

  const stats = useMemo(() => {
    const sD = startOfDay(), sW = startOfWeek(), sM = startOfMonth();
    let td = 0, wk = 0, mo = 0, tot = 0, todayBills = 0;
    const cust = new Set();
    for (const it of items) {
      const t = new Date(it.bills?.created_at || 0);
      const line = Number(it.price) * Number(it.quantity);
      tot += line;
      if (t >= sD) td += line;
      if (t >= sW) wk += line;
      if (t >= sM) mo += line;
      if (it.bills?.customer_id) cust.add(it.bills.customer_id);
    }
    todayBills = new Set(items.filter(i => new Date(i.bills?.created_at || 0) >= sD).map(i => i.bill_id)).size;
    let commission = 0;
    if (employee) {
      if (employee.commission_type === 'percentage') commission = (tot * Number(employee.commission_value)) / 100;
      else commission = Number(employee.commission_value) * items.length;
    }
    return { td, wk, mo, tot, todayBills, customers: cust.size, commission, servicesCount: items.length };
  }, [items, employee]);

  return (
    <div>
      <PageHeader eyebrow={`Welcome, ${profile?.full_name || 'stylist'}`} title="Your day at a glance" />

      {loading ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : !employee ? (
        <div className="luxe-card p-8">
          <div className="tracker">No employee profile</div>
          <div className="font-display text-2xl mt-2">Please contact the salon admin to complete your onboarding.</div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="employee-dashboard">
            <StatCard label="Today Earnings" value={inr(stats.td)} testid="emp-today" accent />
            <StatCard label="Week Earnings" value={inr(stats.wk)} testid="emp-week" />
            <StatCard label="Month Earnings" value={inr(stats.mo)} testid="emp-month" />
            <StatCard label="Total Commission" value={inr(stats.commission)} hint={`${employee.commission_type === 'percentage' ? employee.commission_value + '%' : inr(employee.commission_value) + '/service'}`} testid="emp-commission" />
            <StatCard label="Bills Today" value={<span className="num">{stats.todayBills}</span>} testid="emp-bills-today" />
            <StatCard label="Services Performed" value={<span className="num">{stats.servicesCount}</span>} testid="emp-services" />
            <StatCard label="Customers Served" value={<span className="num">{stats.customers}</span>} testid="emp-customers" />
            <StatCard label="Lifetime Earnings" value={inr(stats.tot)} testid="emp-lifetime" />
          </div>

          <div className="luxe-card p-6 mt-8">
            <div className="tracker mb-4">Recent bills</div>
            {bills.length === 0 ? (
              <div className="text-sm text-muted-foreground">You haven't served any bills yet.</div>
            ) : (
              <div className="divide-y divide-border">
                {bills.slice(0, 15).map((b) => (
                  <Link key={b.id} to={`/employee/invoice/${b.id}`} className="py-3 flex items-center gap-4 hover:bg-secondary/60 rounded-sm px-2 -mx-2">
                    <div className="num text-sm w-32 text-muted-foreground">{b.invoice_number}</div>
                    <div className="flex-1 text-sm">{fmtDateTime(b.created_at)}</div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">{b.payment_method}</div>
                    <div className="num w-28 text-right">{inr(b.total)}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
