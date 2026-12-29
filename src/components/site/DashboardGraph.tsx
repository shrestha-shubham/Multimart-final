export interface GraphBar { label: string; value: number }

/** Visible values and labels keep the graph readable without color or pointer interaction. */
export function DashboardGraph({ title, description, bars, format = String }: {
  title: string; description: string; bars: GraphBar[]; format?: (value: number) => string;
}) {
  const max = Math.max(1, ...bars.map(bar => bar.value));
  return <section className="min-w-0 rounded-xl border border-border bg-card p-5" aria-label={title}>
    <h2 className="font-display text-lg font-semibold">{title}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    <div className="mt-6 space-y-4" role="list" aria-label={`${title} values`}>
      {bars.map(bar => <div key={bar.label} role="listitem">
        <div className="mb-1.5 flex justify-between gap-3 text-sm"><span>{bar.label}</span><span className="shrink-0 font-semibold tabular-nums">{format(bar.value)}</span></div>
        <div className="h-3 overflow-hidden rounded-full bg-secondary" aria-hidden="true"><div className="h-full rounded-full bg-primary" style={{ width: `${bar.value / max * 100}%` }} /></div>
      </div>)}
    </div>
  </section>;
}