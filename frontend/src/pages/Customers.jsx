import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/StatCard';
import { inr, fmtDateTime } from '../lib/format';
import { Search, X } from 'lucide-react';

export default function Customers() {
  const [list, setList] = useState([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [bills, setBills] = useState([]);

  const load = async () => {
    const { data } = await supabase.from('customers').select('*').order('lifetime_spend', { ascending: false });
    setList(data || []);
  };
  useEffect(() => { load(); }, []);

  const filtered = list.filter(c =>
    !query ||
    c.name.toLowerCase().includes(query.toLowerCase()) ||
    (c.phone || '').includes(query)
  );

  const open = async (c) => {
    setSelected(c);
    const { data } = await supabase.from('bills').select('*').eq('customer_id', c.id).order('created_at', { ascending: false });
    setBills(data || []);
  };

  return (
    <div>
      <PageHeader eyebrow="Guests" title="Customers" />

      <div className="mb-6 relative max-w-md">
        <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
        <input data-testid="customer-search" placeholder="Search by name or phone" value={query} onChange={e => setQuery(e.target.value)} className="w-full border border-border bg-white pl-10 pr-3 py-2 rounded-sm focus:outline-none focus:border-primary" />
      </div>

      <div className="luxe-card overflow-hidden">
        <div className="grid grid-cols-12 px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
          <div className="col-span-4">Name</div>
          <div className="col-span-3">Phone</div>
          <div className="col-span-2 text-right">Visits</div>
          <div className="col-span-3 text-right">Lifetime Spend</div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">No customers yet.</div>
        ) : filtered.map(c => (
          <button key={c.id} onClick={() => open(c)} className="w-full grid grid-cols-12 px-6 py-4 items-center text-sm border-b border-border/60 last:border-0 hover:bg-secondary/60 text-left">
            <div className="col-span-4 font-medium">{c.name}</div>
            <div className="col-span-3 num text-muted-foreground">{c.phone}</div>
            <div className="col-span-2 text-right num">{c.total_visits}</div>
            <div className="col-span-3 text-right num">{inr(c.lifetime_spend)}</div>
          </button>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-2xl rounded-sm border border-border p-8 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="tracker">Customer</div>
                <div className="font-display text-3xl">{selected.name}</div>
                <div className="text-sm text-muted-foreground">{selected.phone}</div>
              </div>
              <button onClick={() => setSelected(null)}><X className="h-5 w-5 text-muted-foreground" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="luxe-card p-4"><div className="tracker">Visits</div><div className="num text-2xl mt-1">{selected.total_visits}</div></div>
              <div className="luxe-card p-4"><div className="tracker">Lifetime spend</div><div className="num text-2xl mt-1">{inr(selected.lifetime_spend)}</div></div>
            </div>
            <div className="tracker mb-2">Bill history</div>
            {bills.length === 0 ? (
              <div className="text-sm text-muted-foreground">No previous bills.</div>
            ) : (
              <div className="divide-y divide-border">
                {bills.map(b => (
                  <div key={b.id} className="py-3 flex items-center gap-3 text-sm">
                    <div className="num w-32 text-muted-foreground">{b.invoice_number}</div>
                    <div className="flex-1">{fmtDateTime(b.created_at)}</div>
                    <div className="num">{inr(b.total)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
