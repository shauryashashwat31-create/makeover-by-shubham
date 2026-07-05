import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { generateInvoicePDF } from '../lib/pdf';
import { inr, fmtDateTime } from '../lib/format';
import { Download, Printer, Share2, ArrowLeft, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function InvoiceView() {
  const { id } = useParams();
  const nav = useNavigate();
  const [bill, setBill] = useState(null);
  const [items, setItems] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    (async () => {
      const { data: b } = await supabase.from('bills').select('*').eq('id', id).maybeSingle();
      if (!b) { toast.error('Invoice not found'); return; }
      setBill(b);
      const [{ data: it }, { data: c }, { data: emp }, { data: st }] = await Promise.all([
        supabase.from('bill_items').select('*').eq('bill_id', id),
        b.customer_id ? supabase.from('customers').select('*').eq('id', b.customer_id).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('employees').select('id, profiles(full_name)'),
        supabase.from('settings').select('*').maybeSingle(),
      ]);
      setItems(it || []);
      setCustomer(c);
      setEmployees((emp || []).map(e => ({ id: e.id, full_name: e.profiles?.full_name || '—' })));
      setSettings(st || {});
    })();
  }, [id]);

  if (!bill) return <div className="text-muted-foreground">Loading…</div>;

  const downloadPDF = () => {
    const doc = generateInvoicePDF({ bill, items, customer, employees, settings });
    doc.save(`${bill.invoice_number}.pdf`);
  };

  const printInvoice = () => window.print();

  const whatsappShare = () => {
    const lines = [];
    lines.push(`*${settings.salon_name || 'Makeover by Shubham'}*`);
    lines.push(`Invoice: ${bill.invoice_number}`);
    lines.push(`Date: ${new Date(bill.created_at).toLocaleString()}`);
    lines.push('');
    items.forEach((it) => {
      lines.push(`• ${it.service_name} × ${it.quantity} — ${inr(it.price * it.quantity)}`);
    });
    lines.push('');
    lines.push(`Subtotal: ${inr(bill.subtotal)}`);
    if (Number(bill.discount) > 0) lines.push(`Discount: -${inr(bill.discount)}`);
    lines.push(`GST: ${inr(bill.gst)}`);
    lines.push(`*Total: ${inr(bill.total)}*`);
    lines.push(`Payment: ${bill.payment_method.toUpperCase()}`);
    lines.push('');
    lines.push('Thank you for visiting us! ✨');
    const text = encodeURIComponent(lines.join('\n'));
    const phone = customer?.phone?.replace(/\D/g, '');
    const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank');
  };

  const nativeShare = async () => {
    const text = `${settings.salon_name || 'Makeover by Shubham'} — Invoice ${bill.invoice_number}\nTotal: ${inr(bill.total)}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Invoice', text }); }
      catch (err) { if (err?.name !== 'AbortError') console.warn('share failed', err); }
    } else {
      await navigator.clipboard.writeText(text);
      toast.success('Invoice summary copied');
    }
  };

  return (
    <div>
      <div className="no-print flex items-center justify-between mb-6 flex-wrap gap-2">
        <button onClick={() => nav(-1)} className="text-sm text-muted-foreground flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex gap-2 flex-wrap">
          <button data-testid="invoice-print" onClick={printInvoice} className="flex items-center gap-2 border border-border bg-white px-4 py-2 rounded-sm text-sm hover:bg-secondary">
            <Printer className="h-4 w-4" strokeWidth={1.4} /> Print
          </button>
          <button data-testid="invoice-pdf" onClick={downloadPDF} className="flex items-center gap-2 border border-border bg-white px-4 py-2 rounded-sm text-sm hover:bg-secondary">
            <Download className="h-4 w-4" strokeWidth={1.4} /> PDF
          </button>
          <button data-testid="invoice-whatsapp" onClick={whatsappShare} className="flex items-center gap-2 bg-[#25D366] text-white px-4 py-2 rounded-sm text-sm hover:brightness-95">
            <MessageCircle className="h-4 w-4" strokeWidth={1.6} /> WhatsApp
          </button>
          <button data-testid="invoice-share" onClick={nativeShare} className="flex items-center gap-2 bg-foreground text-background px-4 py-2 rounded-sm text-sm hover:bg-primary">
            <Share2 className="h-4 w-4" strokeWidth={1.6} /> Share
          </button>
        </div>
      </div>

      <div className="luxe-card p-10 max-w-3xl mx-auto" data-testid="invoice-view">
        <div className="flex justify-between items-start flex-wrap gap-6">
          <div>
            <div className="tracker">Tax Invoice</div>
            <h1 className="font-display text-4xl mt-2">{settings.salon_name || 'Makeover by Shubham'}</h1>
            <div className="text-sm text-muted-foreground mt-1">
              {settings.address}<br />
              {settings.phone && <>Phone: {settings.phone}<br /></>}
              {settings.gst_number && <>GSTIN: {settings.gst_number}</>}
            </div>
          </div>
          <div className="text-right">
            <div className="num text-lg">{bill.invoice_number}</div>
            <div className="text-sm text-muted-foreground mt-1">{fmtDateTime(bill.created_at)}</div>
          </div>
        </div>

        <div className="mt-8 grid sm:grid-cols-2 gap-6 text-sm">
          <div>
            <div className="tracker mb-2">Billed to</div>
            <div className="font-medium">{customer?.name || '—'}</div>
            <div className="text-muted-foreground">{customer?.phone || '—'}</div>
          </div>
          <div className="sm:text-right">
            <div className="tracker mb-2">Payment</div>
            <div className="font-medium uppercase">{bill.payment_method}</div>
          </div>
        </div>

        <div className="mt-10 border-t border-border">
          <div className="grid grid-cols-12 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
            <div className="col-span-6">Service</div>
            <div className="col-span-3">Performed by</div>
            <div className="col-span-1 text-right">Qty</div>
            <div className="col-span-2 text-right">Amount</div>
          </div>
          {items.map((it) => (
            <div key={it.id} className="grid grid-cols-12 py-3 text-sm border-b border-border/60">
              <div className="col-span-6">{it.service_name}</div>
              <div className="col-span-3 text-muted-foreground">{employees.find(e => e.id === it.employee_id)?.full_name || '—'}</div>
              <div className="col-span-1 text-right num">{it.quantity}</div>
              <div className="col-span-2 text-right num">{inr(it.price * it.quantity)}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <div className="w-full sm:w-72 text-sm space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="num">{inr(bill.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="num">- {inr(bill.discount)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">GST</span><span className="num">{inr(bill.gst)}</span></div>
            <div className="flex justify-between pt-3 mt-2 border-t border-border">
              <span className="font-display text-xl">Total</span>
              <span className="num text-2xl">{inr(bill.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center text-xs text-muted-foreground">
          Thank you for choosing {settings.salon_name || 'Makeover by Shubham'} — where beauty meets craft.
        </div>
      </div>
    </div>
  );
}
