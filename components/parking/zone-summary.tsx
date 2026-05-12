import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { Zone } from "@/lib/parking-data"

type Props = {
  zone: Zone
}

export function ZoneSummary({ zone }: Props) {
  const spots = zone.cells.flat().filter((c) => c.kind === "spot")
  const total = spots.length
  const available = spots.filter((c) => c.kind === "spot" && c.spot.status === "available").length
  const reserved = spots.filter((c) => c.kind === "spot" && c.spot.status === "reserved").length
  const occupied = spots.filter((c) => c.kind === "spot" && c.spot.status === "occupied").length
  const oos = spots.filter((c) => c.kind === "spot" && c.spot.status === "out-of-service").length
  const occupancy = total > 0 ? Math.round(((total - available) / total) * 100) : 0

  const rows = [
    { label: "Available", value: available, dot: "bg-primary" },
    { label: "Reserved", value: reserved, dot: "bg-accent" },
    { label: "Occupied", value: occupied, dot: "bg-destructive" },
    { label: "O.O.S", value: oos, dot: "bg-muted-foreground/50" },
  ]

  return (
    <Card className="border-border/60 bg-card/80 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Zone summary</p>
          <h3 className="mt-1 text-base font-semibold text-foreground">{zone.name}</h3>
        </div>
        <span className="font-mono text-xs uppercase tracking-widest text-primary">{zone.code}</span>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Occupancy</span>
          <span className="font-mono text-foreground">{occupancy}%</span>
        </div>
        <Progress value={occupancy} className="mt-2 h-2" />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between rounded-md border border-border/60 bg-background/40 px-3 py-2">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <span className={`h-2 w-2 rounded-full ${r.dot}`} aria-hidden="true" />
              {r.label}
            </dt>
            <dd className="font-mono text-foreground">{r.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-xs text-muted-foreground">{zone.description}</p>
    </Card>
  )
}
