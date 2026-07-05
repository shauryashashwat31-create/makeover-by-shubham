import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/StatCard';
import { toast } from 'sonner';
import { Plus, Edit, X, Power } from 'lucide-react';
import { inr } from '../lib/format';

const empty = { name: '', category: '', price: 0, duration: 30, gst: 18, active: true };

export default function Services() {
  const [list, setList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    const { data } = await supabase.from('services').select('*').order('created_at', { ascending: false });
    setList(data || []);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty); setEditingId(null); setShowModal(true); };
  const openEdit = (s) => { setForm(s); setEditingId(s.id); setShowModal(true); };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Name required');
    const payload = {
      name: form.name, category: form.category || null,
      price: Number(form.price), duration: Number(form.duration),
      gst: Number(form.gst), active: form.active,
    };
    const { error } = editingId
      ? await supabase.from('services').update(payload).eq('id', editingId)
      : await supabase.from('services').insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editingId ? 'Service updated' : 'Service created');
    setShowModal(false); load();
  };

  const toggle = async (s) => {
    await supabase.from('services').update({ active: !s.active }).eq('id', s.id);
    load();
  };
  const del = async (s) => {
    if (!window.confirm('Delete this service?')) return;
    const { error } = await supabase.from('services').delete().eq('id', s.id);
    if (error) return toast.error(error.message);
    toast.success('Deleted'); load();
  };

  return (
    <div>
      <PageHeader eyebrow="Catalog" title="Services" actions={
        <button data-testid="add-service" onClick={openCreate} className="flex items-center gap-2 bg-foreground text-background px-4 py-2.5 rounded-sm text-sm hover:bg-primary">
          <Plus className="h-4 w-4" /> New service
        </button>
      } />

      <div className="luxe-card overflow-hidden" data-testid="services-list">
        <div className="grid grid-cols-12 px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
          <div className="col-span-4">Service</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-2 text-right">Duration</div>
          <div className="col-span-1 text-right">GST</div>
          <div className="col-span-2 text-right">Price</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>
        {list.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">Add services to your catalog to start billing.</div>
        ) : list.map(s => (
          <div key={s.id} className="grid grid-cols-12 px-6 py-4 items-center text-sm border-b border-border/60 last:border-0">
            <div className="col-span-4 font-medium">{s.name}
              {!s.active && <span className="ml-2 text-xs text-muted-foreground">(inactive)</span>}
            </div>
            <div className="col-span-2 text-muted-foreground">{s.category || '—'}</div>
            <div className="col-span-2 text-right num">{s.duration} min</div>
            <div className="col-span-1 text-right num">{s.gst}%</div>
            <div className="col-span-2 text-right num">{inr(s.price)}</div>
            <div className="col-span-1 flex justify-end gap-1">
              <button onClick={() => openEdit(s)} className="p-1.5 hover:bg-secondary rounded-sm"><Edit className="h-3.5 w-3.5" /></button>
              <button onClick={() => toggle(s)} className="p-1.5 hover:bg-secondary rounded-sm"><Power className="h-3.5 w-3.5" /></button>
              <button onClick={() => del(s)} className="p-1.5 hover:bg-secondary rounded-sm text-destructive"><X className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-lg rounded-sm border border-border p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="font-display text-2xl">{editingId ? 'Edit service' : 'New service'}</div>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-muted-foreground" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2"><label className="tracker mb-1 block">Name</label>
                <input data-testid="svc-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div className="col-span-2"><label className="tracker mb-1 block">Category</label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Hair, Facial, Nails…" className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div><label className="tracker mb-1 block">Price</label>
                <input data-testid="svc-price" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div><label className="tracker mb-1 block">Duration (min)</label>
                <input type="number" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div><label className="tracker mb-1 block">GST %</label>
                <input type="number" value={form.gst} onChange={e => setForm({ ...form, gst: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input id="active" type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
                <label htmlFor="active" className="tracker">Active</label>
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm border border-border rounded-sm">Cancel</button>
              <button data-testid="svc-save" onClick={save} className="px-4 py-2 text-sm bg-foreground text-background rounded-sm hover:bg-primary">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
