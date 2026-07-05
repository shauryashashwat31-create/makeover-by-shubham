import React from 'react';

export function StatCard({ label, value, hint, testid, accent }) {
  return (
    <div className="luxe-card p-6" data-testid={testid}>
      <div className="tracker">{label}</div>
      <div className={`num text-3xl mt-3 ${accent ? 'text-primary' : ''}`}>{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-2">{hint}</div>}
    </div>
  );
}

export function SectionTitle({ children, hint }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 flex-wrap">
      <h2 className="font-display text-3xl">{children}</h2>
      {hint && <div className="tracker">{hint}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, actions }) {
  return (
    <div className="mb-10 flex items-start justify-between gap-6 flex-wrap">
      <div>
        {eyebrow && <div className="tracker mb-2">{eyebrow}</div>}
        <h1 className="font-display text-4xl sm:text-5xl">{title}</h1>
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="luxe-card p-12 text-center">
      <div className="tracker">Nothing here yet</div>
      <div className="font-display text-2xl mt-2">{title}</div>
      {description && <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
