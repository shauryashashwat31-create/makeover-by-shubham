import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/StatCard';
import { inr } from '../lib/format';
import { Download } from 'lucide-react';

const now = () => new Date();
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(0,0,0,0); return d; };
const monthAgo = () => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; };

const ranges = {
  today: { label: 'Today', from: () => { const d = new Date(); d.setHours(0,0,0,0); return d; } },
  week: { label: 'Last 7 days', from: () => daysAgo(6) },
  month: { label: 'This month', from: () => monthAgo() },
  all: { label: 'All time', from: () => new Date(0) },
};

function toCSV(rows) {
  if (!rows || rows.length === 0) return '';
  const keys = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [keys.join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n');
}
function download(name, content, mime = 'text/csv') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

export default function Reports() {
  const [range, setRange] = useState('week');
  const [bills, setBills] = useState([]);
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    (async () => {
      const [{ data: b }, { data: it }, { data: emp }] = await Promise.all([
        supabase.from('bills').select('*').order('created_at', { ascending: false }),
        supabase.from('bill_items').select('*'),
        supabase.from('employees').select('id, commission_type, commission_value, profiles(full_name)'),
      ]);
      setBills(b || []);
      setItems(it || []);
      setEmployees(emp || []);
    })();
  }, []);

  const from = ranges[range].from();
  const filteredBills = useMemo(() => bills.filter(b => new Date(b.created_at) >= from), [bills, from]);
  const filteredItems = useMemo(() => {
    const billIds = new Set(filteredBills.map(b => b.id));
    return items.filter(it => billIds.has(it.bill_id));
  }, [items, filteredBills]);

  const revenue = filteredBills.reduce((s, b) => s + Number(b.total), 0);
  const gstTotal = filteredBills.reduce((s, b) => s + Number(b.gst), 0);
  const discTotal = filteredBills.reduce((s, b) => s + Number(b.discount), 0);

  const byService = useMemo(() => {
    const map = new Map();
    for (const it of filteredItems) {
      const k = it.service_name;
      const cur = map.get(k) || { service: k, quantity: 0, revenue: 0 };
      cur.quantity += Number(it.quantity);
      cur.revenue += Number(it.price) * Number(it.quantity);
      map.set(k, cur);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [filteredItems]);

  const byEmployee = useMemo(() => {
    const map = new Map();
    for (const it of filteredItems) {
      if (!it.employee_id) continue;
      const cur = map.get(it.employee_id) || { id: it.employee_id, services: 0, revenue: 0 };
      cur.services += Number(it.quantity);
      cur.revenue += Number(it.price) * Number(it.quantity);
      map.set(it.employee_id, cur);
    }
    return [...map.values()].map(x => {
      const emp = employees.find(e => e.id === x.id);
      const name = emp?.profiles?.full_name || 'Unknown';
      let commission = 0;
      if (emp) {
        if (emp.commission_type === 'percentage') commission = (x.revenue * Number(emp.commission_value)) / 100;
        else commission = Number(emp.commission_value) * x.services;
      }
      return { employee: name, services: x.services, revenue: x.revenue, commission };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [filteredItems, employees]);

  const exportCsv = (name, rows) => download(`${name}-${range}.csv`, toCSV(rows));

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        actions={
          <div className="flex flex-wrap gap-2">
            {Object.entries(ranges).map(([k, v]) => (
              <button key={k} onClick={() => setRange(k)} className={`px-3 py-1.5 text-xs rounded-sm border ${range === k ? 'bg-foreground text-background border-foreground' : 'border-border bg-white'}`}>
                {v.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        <div className="luxe-card p-6"><div className="tracker">Revenue</div><div className="num text-2xl mt-2">{inr(revenue)}</div></div>
        <div className="luxe-card p-6"><div className="tracker">Bills</div><div className="num text-2xl mt-2">{filteredBills.length}</div></div>
        <div className="luxe-card p-6"><div className="tracker">GST collected</div><div className="num text-2xl mt-2">{inr(gstTotal)}</div></div>
        <div className="luxe-card p-6"><div className="tracker">Discounts</div><div className="num text-2xl mt-2">{inr(discTotal)}</div></div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="luxe-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="tracker">By service</div>
            <button data-testid="export-services" onClick={() => exportCsv('services', byService)} className="text-xs flex items-center gap-1 hover:text-primary">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
          {byService.length === 0 ? <div className="text-sm text-muted-foreground">No data.</div> : (
            <div className="divide-y divide-border">
              {byService.map(s => (
                <div key={s.service} className="py-2 flex items-center gap-4 text-sm">
                  <div className="flex-1">{s.service}</div>
                  <div className="num text-muted-foreground">{s.quantity}×</div>
                  <div className="num w-28 text-right">{inr(s.revenue)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="luxe-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="tracker">By employee (commission)</div>
            <button data-testid="export-employees" onClick={() => exportCsv('employees', byEmployee)} className="text-xs flex items-center gap-1 hover:text-primary">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
          {byEmployee.length === 0 ? <div className="text-sm text-muted-foreground">No data.</div> : (
            <div className="divide-y divide-border">
              {byEmployee.map(e => (
                <div key={e.employee} className="py-2 flex items-center gap-4 text-sm">
                  <div className="flex-1">{e.employee}</div>
                  <div className="num text-muted-foreground">{e.services} svc</div>
                  <div className="num w-24 text-right">{inr(e.revenue)}</div>
                  <div className="num w-24 text-right text-primary">{inr(e.commission)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="luxe-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="tracker">Revenue by bill</div>
            <button data-testid="export-bills" onClick={() => exportCsv('bills', filteredBills.map(b => ({ invoice: b.invoice_number, date: b.created_at, subtotal: b.subtotal, discount: b.discount, gst: b.gst, total: b.total, method: b.payment_method })))} className="text-xs flex items-center gap-1 hover:text-primary">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
          {filteredBills.length === 0 ? <div className="text-sm text-muted-foreground">No bills in range.</div> : (
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {filteredBills.map(b => (
                <div key={b.id} className="py-2 flex items-center gap-4 text-sm">
                  <div className="num w-32 text-muted-foreground">{b.invoice_number}</div>
                  <div className="flex-1">{new Date(b.created_at).toLocaleString()}</div>
                  <div className="text-xs uppercase text-muted-foreground">{b.payment_method}</div>
                  <div className="num w-28 text-right">{inr(b.total)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
