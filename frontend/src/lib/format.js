export function inr(n) {
  const v = Number(n || 0);
  return '₹ ' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function inrShort(n) {
  const v = Number(n || 0);
  if (v >= 10000000) return '₹ ' + (v / 10000000).toFixed(2) + ' Cr';
  if (v >= 100000) return '₹ ' + (v / 100000).toFixed(2) + ' L';
  if (v >= 1000) return '₹ ' + (v / 1000).toFixed(1) + 'K';
  return '₹ ' + v.toFixed(0);
}

export function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
