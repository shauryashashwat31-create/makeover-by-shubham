import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const GOLD = [197, 160, 89];
const DARK = [26, 26, 26];
const MUTED = [110, 110, 110];

export function generateInvoicePDF({ bill, items, customer, employees, settings }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;

  // Header brand
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK);
  doc.setFontSize(22);
  doc.text(settings?.salon_name || 'Makeover by Shubham', margin, 70);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1.2);
  doc.line(margin, 82, margin + 60, 82);

  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  const rightX = pageW - margin;
  const addrLines = [
    settings?.address || '',
    settings?.phone ? `Phone: ${settings.phone}` : '',
    settings?.gst_number ? `GSTIN: ${settings.gst_number}` : '',
  ].filter(Boolean);
  addrLines.forEach((l, i) => doc.text(l, rightX, 60 + i * 12, { align: 'right' }));

  // Invoice title box
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text('TAX INVOICE', margin, 120);
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(`Invoice # ${bill.invoice_number}`, margin, 138);
  doc.text(`Date: ${new Date(bill.created_at).toLocaleString()}`, margin, 152);

  // Customer block
  doc.setFontSize(10);
  doc.setTextColor(...DARK);
  doc.text('Billed To', rightX - 200, 120);
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(customer?.name || '—', rightX - 200, 138);
  doc.text(customer?.phone || '—', rightX - 200, 152);

  // Table
  const rows = items.map((it) => {
    const empName = employees.find((e) => e.id === it.employee_id)?.full_name || '—';
    const line = Number(it.price) * Number(it.quantity);
    return [it.service_name, empName, String(it.quantity), inr(it.price), inr(line)];
  });

  autoTable(doc, {
    startY: 180,
    head: [['Service', 'Performed by', 'Qty', 'Price', 'Amount']],
    body: rows,
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 8, textColor: DARK },
    headStyles: {
      fillColor: [245, 243, 238],
      textColor: DARK,
      fontStyle: 'bold',
      halign: 'left',
    },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
    margin: { left: margin, right: margin },
  });

  let y = doc.lastAutoTable.finalY + 20;
  const labelX = pageW - margin - 180;
  const valX = pageW - margin;

  const line = (label, value, bold = false) => {
    doc.setFontSize(bold ? 11 : 9);
    doc.setTextColor(...(bold ? DARK : MUTED));
    doc.text(label, labelX, y);
    doc.setTextColor(...DARK);
    doc.text(inr(value), valX, y, { align: 'right' });
    y += bold ? 20 : 16;
  };

  line('Subtotal', bill.subtotal);
  line('Discount', -Math.abs(bill.discount || 0));
  line('GST', bill.gst);
  doc.setDrawColor(...GOLD);
  doc.line(labelX, y - 8, valX, y - 8);
  line('Total', bill.total, true);

  y += 4;
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(`Payment Method: ${(bill.payment_method || '').toUpperCase()}`, margin, y);

  // Footer
  const footY = doc.internal.pageSize.getHeight() - 60;
  doc.setDrawColor(230, 227, 220);
  doc.line(margin, footY, pageW - margin, footY);
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text('Thank you for choosing Makeover by Shubham — where beauty meets craft.', pageW / 2, footY + 20, { align: 'center' });

  return doc;
}

export function inr(n) {
  const v = Number(n || 0);
  return '₹ ' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
