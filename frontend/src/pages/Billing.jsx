import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/StatCard';
import { toast } from 'sonner';
import { inr } from '../lib/format';
import { Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export default function Billing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [rows, setRows] = useState([{ id: crypto.randomUUID(), serviceId: '', qty: 1, employeeId: '' }]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [primaryEmployeeId, setPrimaryEmployeeId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: svc }, { data: emp }] = await Promise.all([
        supabase.from('services').select('*').eq('active', true).order('name'),
        supabase.from('employees').select('id, profile_id, designation, active, profiles(full_name)').eq('active', true),
      ]);
      setServices(svc || []);
      setEmployees((emp || []).map(e => ({ ...e, full_name: e.profiles?.full_name || '—' })));
    })();
  }, []);

  const totals = useMemo(() => {
    let subtotal = 0, gst = 0;
    for (const r of rows) {
      const s = services.find(x => x.id === r.serviceId);
      if (!s) continue;
      const line = Number(s.price) * Number(r.qty || 1);
      subtotal += line;
      gst += (line * Number(s.gst || 0)) / 100;
    }
    const disc = Math.min(Number(discount || 0), subtotal);
    const total = subtotal - disc + gst;
    return { subtotal, gst, disc, total };
  }, [rows, services, discount]);

  const addRow = () => setRows([...rows, { id: crypto.randomUUID(), serviceId: '', qty: 1, employeeId: primaryEmployeeId }]);
  const removeRow = (i) => setRows(rows.filter((_, idx) => idx !== i));
  const updateRow = (i, patch) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const submit = async () => {
    if (!customerName.trim() || !customerPhone.trim()) return toast.error('Customer name and phone are required');
    if (!/^[0-9+\-\s]{7,15}$/.test(customerPhone.trim())) return toast.error('Invalid phone number');
    if (!primaryEmployeeId) return toast.error('Select the billing employee');
    const validRows = rows.filter(r => r.serviceId);
    if (validRows.length === 0) return toast.error('Add at least one service');
    if (validRows.some(r => !r.employeeId)) return toast.error('Assign an employee to every service');

    setSaving(true);
    try {
      // Upsert customer by phone
      const phone = customerPhone.trim();
      const { data: existing } = await supabase.from('customers').select('*').eq('phone', phone).maybeSingle();
      let customer = existing;
      if (!customer) {
        const { data: c, error: cErr } = await supabase.from('customers').insert({ name: customerName.trim(), phone }).select().single();
        if (cErr) throw cErr;
        customer = c;
      } else if (customer.name !== customerName.trim()) {
        await supabase.from('customers').update({ name: customerName.trim() }).eq('id', customer.id);
      }

      // Invoice number via RPC
      const { data: settings } = await supabase.from('settings').select('invoice_prefix').maybeSingle();
      const prefix = settings?.invoice_prefix || 'MBS';
      const { data: inv, error: invErr } = await supabase.rpc('next_invoice_number', { prefix });
      if (invErr) throw invErr;

      const billPayload = {
        invoice_number: inv,
        customer_id: customer.id,
        employee_id: primaryEmployeeId,
        subtotal: totals.subtotal,
        discount: totals.disc,
        gst: totals.gst,
        total: totals.total,
        payment_method: paymentMethod,
        created_by: user?.id,
      };
      const { data: bill, error: billErr } = await supabase.from('bills').insert(billPayload).select().single();
      if (billErr) throw billErr;

      const itemsPayload = validRows.map(r => {
        const s = services.find(x => x.id === r.serviceId);
        return {
          bill_id: bill.id,
          service_id: s.id,
          employee_id: r.employeeId,
          service_name: s.name,
          quantity: Number(r.qty || 1),
          price: Number(s.price),
          gst: Number(s.gst || 0),
        };
      });
      const { error: itErr } = await supabase.from('bill_items').insert(itemsPayload);
      if (itErr) throw itErr;

      toast.success(`Invoice ${inv} created`);
      navigate(`/admin/invoice/${bill.id}`);
    } catch (e) {
      toast.error(e.message || 'Failed to create bill');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Billing" title="New Invoice" />

      <div className="grid lg:grid-cols-3 gap-6" data-testid="billing-page">
        <div className="lg:col-span-2 space-y-6">
          <div className="luxe-card p-6">
            <div className="tracker mb-4">Customer</div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="tracker mb-2 block">Name</label>
                <input data-testid="cust-name-input" value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="tracker mb-2 block">Phone</label>
                <input data-testid="cust-phone-input" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className="w-full border-b border-border bg-transparent py-2 focus:outline-none focus:border-primary" />
              </div>
            </div>
          </div>

          <div className="luxe-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="tracker">Services</div>
              <button data-testid="add-service-row" onClick={addRow} className="text-sm flex items-center gap-1 text-primary hover:underline">
                <Plus className="h-3.5 w-3.5" /> Add service
              </button>
            </div>
            <div className="space-y-3">
              {rows.map((r, i) => (
                <div key={r.id} className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-12 sm:col-span-5">
                    <label className="tracker mb-1 block">Service</label>
                    <select data-testid={`row-service-${i}`} value={r.serviceId} onChange={e => updateRow(i, { serviceId: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary">
                      <option value="">Select</option>
                      {services.map(s => <option key={s.id} value={s.id}>{s.name} — {inr(s.price)}</option>)}
                    </select>
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="tracker mb-1 block">Qty</label>
                    <input type="number" min={1} value={r.qty} onChange={e => updateRow(i, { qty: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
                  </div>
                  <div className="col-span-6 sm:col-span-4">
                    <label className="tracker mb-1 block">Performed by</label>
                    <select data-testid={`row-employee-${i}`} value={r.employeeId} onChange={e => updateRow(i, { employeeId: e.target.value })} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary">
                      <option value="">Select</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <button data-testid={`row-delete-${i}`} onClick={() => removeRow(i)} className="w-full h-9 flex items-center justify-center border border-border rounded-sm text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-4 w-4" strokeWidth={1.4} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="luxe-card p-6">
            <div className="tracker mb-4">Payment</div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="tracker mb-2 block">Billing employee</label>
                <select data-testid="primary-employee" value={primaryEmployeeId} onChange={e => setPrimaryEmployeeId(e.target.value)} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary">
                  <option value="">Select</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="tracker mb-2 block">Method</label>
                <select data-testid="payment-method" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
              <div>
                <label className="tracker mb-2 block">Discount (₹)</label>
                <input type="number" min={0} value={discount} onChange={e => setDiscount(e.target.value)} className="w-full border border-border bg-transparent py-2 px-2 rounded-sm focus:outline-none focus:border-primary" />
              </div>
            </div>
          </div>
        </div>

        <div className="luxe-card p-6 h-fit lg:sticky lg:top-8">
          <div className="tracker mb-4">Summary</div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="num">{inr(totals.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="num">- {inr(totals.disc)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">GST</span><span className="num">{inr(totals.gst)}</span></div>
            <div className="pt-3 mt-3 border-t border-border flex justify-between items-baseline">
              <span className="font-display text-xl">Total</span>
              <span className="num text-2xl">{inr(totals.total)}</span>
            </div>
          </div>
          <button
            data-testid="create-invoice-button"
            disabled={saving}
            onClick={submit}
            className="mt-6 w-full bg-foreground text-background py-3 rounded-sm hover:bg-primary transition-colors disabled:opacity-60"
          >
            {saving ? 'Creating…' : 'Create Invoice'}
          </button>
        </div>
      </div>
    </div>
  );
}
