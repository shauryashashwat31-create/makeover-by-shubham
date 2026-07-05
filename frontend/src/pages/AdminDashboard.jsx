import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { StatCard, PageHeader } from '../components/StatCard';
import { inr, inrShort, fmtDateTime } from '../lib/format';
import { Link } from 'react-router-dom';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { ArrowUpRight } from 'lucide-react';

const startOfDay = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const startOfWeek = () => { const d = new Date(); d.setDate(d.getDate() - 6); d.setHours(0,0,0,0); return d; };
const startOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; };

export default function AdminDashboard() {
  const [bills, setBills] = useState([]);
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState(0);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [{ data: b }, { data: it }, { count: c }, { data: emp }] = await Promise.all([
        supabase.from('bills').select('*').order('created_at', { ascending: false }),
        supabase.from('bill_items').select('*'),
        supabase.from('customers').select('*', { count: 'exact', head: true }),
        supabase.from('employees').select('id, profile_id, designation, active, profiles(full_name)').eq('active', true),
      ]);
      setBills(b || []);
      setItems(it || []);
      setCustomers(c || 0);
      setEmployees(emp || []);
      setLoading(false);
    })();
  }, []);

  const { todayRev, weekRev, monthRev, totalRev, todayBills } = useMemo(() => {
    const sD = startOfDay(), sW = startOfWeek(), sM = startOfMonth();
    let td = 0, wk = 0, mo = 0, tot = 0, tdB = 0;
    for (const b of bills) {
      const t = new Date(b.created_at);
      tot += Number(b.total);
      if (t >= sD) { td += Number(b.total); tdB += 1; }
      if (t >= sW) wk += Number(b.total);
      if (t >= sM) mo += Number(b.total);
    }
    return { todayRev: td, weekRev: wk, monthRev: mo, totalRev: tot, todayBills: tdB };
  }, [bills]);

  const chartData = useMemo(() => {
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
      days.push({ key: d.getTime(), label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), revenue: 0 });
    }
    const idx = new Map(days.map((d, i) => [new Date(d.key).toDateString(), i]));
    for (const b of bills) {
      const k = new Date(b.created_at).toDateString();
      if (idx.has(k)) days[idx.get(k)].revenue += Number(b.total);
    }
    return days;
  }, [bills]);

  const topServices = useMemo(() => {
    const map = new Map();
    for (const it of items) {
      const k = it.service_name || 'Service';
      const cur = map.get(k) || { name: k, count: 0, revenue: 0 };
      cur.count += Number(it.quantity);
      cur.revenue += Number(it.price) * Number(it.quantity);
      map.set(k, cur);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [items]);

  const topEmployees = useMemo(() => {
    const map = new Map();
    for (const it of items) {
      if (!it.employee_id) continue;
      const cur = map.get(it.employee_id) || { id: it.employee_id, count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += Number(it.price) * Number(it.quantity);
      map.set(it.employee_id, cur);
    }
    const empName = new Map(employees.map(e => [e.id, e.profiles?.full_name || '—']));
    return [...map.values()]
      .map(x => ({ ...x, name: empName.get(x.id) || 'Unknown' }))
      .sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [items, employees]);

  return (
    <div>
      <PageHeader eyebrow="Overview" title="Salon Command" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="admin-dashboard">
        <StatCard label="Today's Revenue" value={inr(todayRev)} testid="stat-today-revenue" accent />
        <StatCard label="Week Revenue" value={inr(weekRev)} testid="stat-week-revenue" />
        <StatCard label="Month Revenue" value={inr(monthRev)} testid="stat-month-revenue" />
        <StatCard label="Lifetime Revenue" value={inrShort(totalRev)} testid="stat-total-revenue" />
        <StatCard label="Bills Today" value={<span className="num">{todayBills}</span>} testid="stat-bills-today" />
        <StatCard label="Total Bills" value={<span className="num">{bills.length}</span>} testid="stat-total-bills" />
        <StatCard label="Customers" value={<span className="num">{customers}</span>} testid="stat-total-customers" />
        <StatCard label="Employees" value={<span className="num">{employees.length}</span>} testid="stat-total-employees" />
      </div>

      {/* Chart */}
      <div className="luxe-card p-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="tracker">Revenue trend</div>
            <div className="font-display text-2xl mt-1">Last 14 days</div>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#EDE9E1" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" stroke="#8a8478" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis stroke="#8a8478" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'K' : v)} />
              <Tooltip
                contentStyle={{ background: 'white', border: '1px solid #EDE9E1', borderRadius: 4, fontFamily: 'Outfit' }}
                formatter={(v) => inr(v)}
              />
              <Line type="monotone" dataKey="revenue" stroke="#B8934A" strokeWidth={2} dot={{ r: 3, fill: '#B8934A' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Best selling + Top employees */}
      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <div className="luxe-card p-6">
          <div className="tracker mb-4">Best selling services</div>
          {topServices.length === 0 && <div className="text-sm text-muted-foreground">No services billed yet.</div>}
          <div className="divide-y divide-border">
            {topServices.map((s, i) => (
              <div key={s.name} className="py-3 flex items-center gap-4">
                <div className="w-6 num text-muted-foreground">{String(i + 1).padStart(2, '0')}</div>
                <div className="flex-1">{s.name}</div>
                <div className="num text-sm text-muted-foreground">{s.count}×</div>
                <div className="num w-28 text-right">{inr(s.revenue)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="luxe-card p-6">
          <div className="tracker mb-4">Top employees</div>
          {topEmployees.length === 0 && <div className="text-sm text-muted-foreground">No performance data yet.</div>}
          <div className="divide-y divide-border">
            {topEmployees.map((e, i) => (
              <div key={e.id} className="py-3 flex items-center gap-4">
                <div className="w-6 num text-muted-foreground">{String(i + 1).padStart(2, '0')}</div>
                <div className="flex-1">{e.name}</div>
                <div className="num text-sm text-muted-foreground">{e.count} svc</div>
                <div className="num w-28 text-right">{inr(e.revenue)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent bills */}
      <div className="luxe-card p-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="tracker">Recent bills</div>
            <div className="font-display text-2xl mt-1">Latest 10 invoices</div>
          </div>
          <Link to="/admin/billing" className="text-sm text-primary flex items-center gap-1 hover:underline">
            New invoice <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : bills.length === 0 ? (
          <div className="text-sm text-muted-foreground">No bills yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {bills.slice(0, 10).map((b) => (
              <Link key={b.id} to={`/admin/invoice/${b.id}`} className="py-3 flex items-center gap-4 hover:bg-secondary/60 rounded-sm px-2 -mx-2">
                <div className="num text-sm w-32 text-muted-foreground">{b.invoice_number}</div>
                <div className="flex-1 text-sm">{fmtDateTime(b.created_at)}</div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{b.payment_method}</div>
                <div className="num w-28 text-right">{inr(b.total)}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
