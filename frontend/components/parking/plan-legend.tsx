import { Accessibility, Zap } from "lucide-react"

const items: { label: string; swatch: string; icon?: React.ReactNode }[] = [
  { label: "Available", swatch: "bg-primary/25 border-primary" },
  { label: "Reserved", swatch: "bg-accent/25 border-accent" },
  { label: "Occupied", swatch: "bg-destructive/25 border-destructive" },
  { label: "Out of service", swatch: "bg-muted border-border" },
]

export function PlanLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-2">
          <span className={`inline-block h-3 w-5 rounded-sm border ${it.swatch}`} aria-hidden="true" />
          <span>{it.label}</span>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <span className="inline-flex h-3 w-5 items-center justify-center rounded-sm border border-primary/60 text-primary">
          <Zap className="h-2.5 w-2.5" />
        </span>
        <span>EV</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-flex h-3 w-5 items-center justify-center rounded-sm border border-primary/60 text-primary">
          <Accessibility className="h-2.5 w-2.5" />
        </span>
        <span>Accessible</span>
      </div>
    </div>
  )
}
