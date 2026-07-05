import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/StatCard';
import { toast } from 'sonner';

const empty = { salon_name: 'Makeover by Shubham', address: '', phone: '', gst_number: '', invoice_prefix: 'MBS', logo_url: '', theme: 'light' };

export default function Settings() {
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('settings').select('*').maybeSingle();
      if (data) setForm({ ...empty, ...data });
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('settings').update({
      salon_name: form.salon_name, address: form.address, phone: form.phone,
      gst_number: form.gst_number, invoice_prefix: form.invoice_prefix,
      logo_url: form.logo_url, theme: form.theme, updated_at: new Date().toISOString(),
    }).eq('id', 1);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success('Settings saved');
  };

  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Configuration" title="Settings" />

      <div className="luxe-card p-8 space-y-6">
        <div>
          <label className="tracker mb-2 block">Salon name</label>
          <input data-testid="salon-name" value={form.salon_name} onChange={e => setForm({ ...form, salon_name: e.target.value })} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
        </div>
        <div>
          <label className="tracker mb-2 block">Address</label>
          <textarea rows={2} value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full border border-border bg-transparent py-2 px-3 rounded-sm focus:outline-none focus:border-primary" />
        </div>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label className="tracker mb-2 block">Phone</label>
            <input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="tracker mb-2 block">GST number</label>
            <input value={form.gst_number || ''} onChange={e => setForm({ ...form, gst_number: e.target.value })} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="tracker mb-2 block">Invoice prefix</label>
            <input value={form.invoice_prefix || ''} onChange={e => setForm({ ...form, invoice_prefix: e.target.value })} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="tracker mb-2 block">Logo URL</label>
            <input value={form.logo_url || ''} onChange={e => setForm({ ...form, logo_url: e.target.value })} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
          </div>
        </div>
        <div className="flex justify-end pt-4">
          <button data-testid="save-settings" disabled={saving} onClick={save} className="px-5 py-2.5 bg-foreground text-background rounded-sm hover:bg-primary disabled:opacity-60 text-sm">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
