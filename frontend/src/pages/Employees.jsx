import React, { useEffect, useState } from 'react';
import { supabase, supabaseEphemeral } from '../lib/supabase';
import { PageHeader } from '../components/StatCard';
import { Plus, Edit, X, Power } from 'lucide-react';
import { toast } from 'sonner';

const empty = {
  full_name: '', email: '', password: '', phone: '', designation: '',
  employee_code: '', commission_type: 'percentage', commission_value: 10,
};

export default function Employees() {
  const [list, setList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('employees')
      .select('*, profiles(full_name, email, role, active)')
      .order('created_at', { ascending: false });
    setList(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(empty); setEditingId(null); setShowModal(true); };
  const openEdit = (e) => {
    setForm({
      full_name: e.profiles?.full_name || '',
      email: e.profiles?.email || '',
      password: '',
      phone: e.phone || '',
      designation: e.designation || '',
      employee_code: e.employee_code || '',
      commission_type: e.commission_type,
      commission_value: e.commission_value,
    });
    setEditingId(e.id);
    setShowModal(true);
  };

  const save = async () => {
    if (!form.full_name.trim()) return toast.error('Name required');
    if (!editingId && (!form.email.trim() || !form.password || form.password.length < 6))
      return toast.error('Email and password (min 6) required');

    setSaving(true);
    try {
      if (editingId) {
        // Update employee + profile name
        const emp = list.find(x => x.id === editingId);
        await supabase.from('profiles').update({ full_name: form.full_name }).eq('id', emp.profile_id);
        const { error } = await supabase.from('employees').update({
          phone: form.phone, designation: form.designation, employee_code: form.employee_code,
          commission_type: form.commission_type, commission_value: Number(form.commission_value),
        }).eq('id', editingId);
        if (error) throw error;
        toast.success('Employee updated');
      } else {
        // 1) create auth user via ephemeral client (admin stays signed in)
        const eph = supabaseEphemeral();
        const { data: signUp, error: authErr } = await eph.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { full_name: form.full_name } },
        });
        if (authErr) throw authErr;
        const uid = signUp.user?.id;
        if (!uid) throw new Error('Signup failed');

        // 2) insert profile (admin session)
        const { error: pErr } = await supabase.from('profiles').insert({
          id: uid, full_name: form.full_name, email: form.email.trim(), role: 'employee', active: true,
        });
        if (pErr) throw pErr;

        // 3) insert employee row
        const { error: eErr } = await supabase.from('employees').insert({
          profile_id: uid, phone: form.phone, designation: form.designation,
          employee_code: form.employee_code || null,
          commission_type: form.commission_type, commission_value: Number(form.commission_value),
        });
        if (eErr) throw eErr;
        toast.success('Employee created');
      }
      setShowModal(false);
      await load();
    } catch (e) {
      toast.error(e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (e) => {
    await supabase.from('employees').update({ active: !e.active }).eq('id', e.id);
    await supabase.from('profiles').update({ active: !e.active }).eq('id', e.profile_id);
    toast.success(!e.active ? 'Activated' : 'Deactivated');
    load();
  };

  const del = async (e) => {
    if (!window.confirm('Delete this employee? Their auth account will remain but access will be revoked.')) return;
    await supabase.from('employees').delete().eq('id', e.id);
    await supabase.from('profiles').update({ active: false }).eq('id', e.profile_id);
    toast.success('Employee removed');
    load();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title="Employees"
        actions={
          <button data-testid="add-employee-button" onClick={openCreate} className="flex items-center gap-2 bg-foreground text-background px-4 py-2.5 rounded-sm text-sm hover:bg-primary">
            <Plus className="h-4 w-4" /> New employee
          </button>
        }
      />

      <div className="luxe-card overflow-hidden" data-testid="employees-list">
        <div className="grid grid-cols-12 px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
          <div className="col-span-3">Name</div>
          <div className="col-span-3">Email</div>
          <div className="col-span-2">Designation</div>
          <div className="col-span-2">Commission</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading…</div>
        ) : list.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">No employees yet. Add your first team member.</div>
        ) : list.map((e) => (
          <div key={e.id} className="grid grid-cols-12 px-6 py-4 items-center text-sm border-b border-border/60 last:border-0">
            <div className="col-span-3 font-medium">{e.profiles?.full_name || '—'}<div className="text-xs text-muted-foreground">{e.employee_code || ''}</div></div>
            <div className="col-span-3 text-muted-foreground truncate">{e.profiles?.email}</div>
            <div className="col-span-2">{e.designation || '—'}</div>
            <div className="col-span-2 num">{e.commission_type === 'percentage' ? `${e.commission_value}%` : `₹${e.commission_value}`}</div>
            <div className="col-span-1">
              <span className={`text-xs px-2 py-0.5 rounded ${e.active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                {e.active ? 'Active' : 'Off'}
              </span>
            </div>
            <div className="col-span-1 flex justify-end gap-1">
              <button onClick={() => openEdit(e)} className="p-1.5 hover:bg-secondary rounded-sm"><Edit className="h-3.5 w-3.5" /></button>
              <button onClick={() => toggleActive(e)} className="p-1.5 hover:bg-secondary rounded-sm"><Power className="h-3.5 w-3.5" /></button>
              <button onClick={() => del(e)} className="p-1.5 hover:bg-secondary rounded-sm text-destructive"><X className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-lg rounded-sm border border-border p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="tracker">{editingId ? 'Edit' : 'New'}</div>
                <div className="font-display text-2xl">Employee details</div>
              </div>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-muted-foreground" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2"><label className="tracker mb-1 block">Full name</label>
                <input data-testid="emp-name" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div className="col-span-2"><label className="tracker mb-1 block">Email {editingId && <span className="text-muted-foreground normal-case">(read-only)</span>}</label>
                <input data-testid="emp-email" disabled={!!editingId} type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary disabled:opacity-60" />
              </div>
              {!editingId && (
                <div className="col-span-2"><label className="tracker mb-1 block">Password</label>
                  <input data-testid="emp-password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
                </div>
              )}
              <div><label className="tracker mb-1 block">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div><label className="tracker mb-1 block">Employee code</label>
                <input value={form.employee_code} onChange={e => setForm({ ...form, employee_code: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
              <div className="col-span-2"><label className="tracker mb-1 block">Designation</label>
                <input value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" placeholder="Senior Stylist, Nail Artist…" />
              </div>
              <div><label className="tracker mb-1 block">Commission type</label>
                <select value={form.commission_type} onChange={e => setForm({ ...form, commission_type: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary">
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed (per service)</option>
                </select>
              </div>
              <div><label className="tracker mb-1 block">Commission value</label>
                <input type="number" min={0} value={form.commission_value} onChange={e => setForm({ ...form, commission_value: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm border border-border rounded-sm">Cancel</button>
              <button data-testid="emp-save" disabled={saving} onClick={save} className="px-4 py-2 text-sm bg-foreground text-background rounded-sm hover:bg-primary disabled:opacity-60">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
