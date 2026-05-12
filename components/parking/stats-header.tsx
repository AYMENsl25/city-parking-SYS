import { Car, CircleCheck, CircleDollarSign, Clock } from "lucide-react"
import { Card } from "@/components/ui/card"
import type { Zone, Reservation } from "@/lib/parking-data"

type Props = {
  zones: Zone[]
  reservations: Reservation[]
}

export function StatsHeader({ zones, reservations }: Props) {
  const allSpots = zones.flatMap((z) => z.cells.flat()).filter((c) => c.kind === "spot")
  const total = allSpots.length
  const available = allSpots.filter((c) => c.kind === "spot" && c.spot.status === "available").length
  const occupancy = total > 0 ? Math.round(((total - available) / total) * 100) : 0
  const activeReservations = reservations.filter((r) => r.status === "active").length
  const revenue = reservations.filter((r) => r.status !== "cancelled").reduce((s, r) => s + r.amount, 0)

  const stats = [
    {
      label: "Live occupancy",
      value: `${occupancy}%`,
      hint: `${total - available} / ${total} spots in use`,
      Icon: Car,
      tone: "primary" as const,
    },
    {
      label: "Available now",
      value: available.toString(),
      hint: "across all zones",
      Icon: CircleCheck,
      tone: "primary" as const,
    },
    {
      label: "Active reservations",
      value: activeReservations.toString(),
      hint: "ending in next 4h",
      Icon: Clock,
      tone: "accent" as const,
    },
    {
      label: "Revenue · today",
      value: `₺${revenue.toFixed(2)}`,
      hint: `${reservations.length} transactions`,
      Icon: CircleDollarSign,
      tone: "accent" as const,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {stats.map(({ label, value, hint, Icon, tone }) => (
        <Card
          key={label}
          className="border-border/60 bg-card/80 p-4 backdrop-blur-sm transition-colors hover:bg-card"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
              <p className="mt-2 font-mono text-2xl font-semibold leading-none text-foreground md:text-3xl">
                {value}
              </p>
              <p className="mt-2 truncate text-xs text-muted-foreground">{hint}</p>
            </div>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                tone === "primary"
                  ? "bg-primary/15 text-primary"
                  : "bg-accent/15 text-accent"
              }`}
              aria-hidden="true"
            >
              <Icon className="h-4 w-4" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
