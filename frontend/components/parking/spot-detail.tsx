"use client"

import { Accessibility, Car, MapPin, Tag, Zap } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  SPOT_TYPE_LABEL,
  STATUS_LABEL,
  type Spot,
  type SpotStatus,
  type Zone,
} from "@/lib/parking-data"

type Props = {
  zone: Zone
  spot: Spot | null
  onReserve: () => void
}

const statusBadge: Record<
  SpotStatus,
  { className: string; label: string }
> = {
  available: {
    className: "border-primary/40 bg-primary/15 text-primary",
    label: "Available",
  },
  reserved: {
    className: "border-accent/40 bg-accent/15 text-accent",
    label: "Reserved",
  },
  occupied: {
    className: "border-destructive/40 bg-destructive/15 text-destructive",
    label: "Occupied",
  },
  "out-of-service": {
    className: "border-border bg-muted text-muted-foreground",
    label: "Out of service",
  },
}

function TypeIcon({ type }: { type: Spot["type"] }) {
  if (type === "ev") return <Zap className="h-4 w-4" aria-hidden="true" />
  if (type === "accessible") return <Accessibility className="h-4 w-4" aria-hidden="true" />
  return <Car className="h-4 w-4" aria-hidden="true" />
}

export function SpotDetail({ zone, spot, onReserve }: Props) {
  if (!spot) {
    return (
      <Card className="flex h-full flex-col items-center justify-center gap-3 border-dashed border-border/60 bg-card/60 p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MapPin className="h-5 w-5" />
        </div>
        <div>
          <p className="font-medium text-foreground">No spot selected</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap any available spot on the plan to see details and book it.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline" className="border-border/60">
            {zone.name}
          </Badge>
          <span className="font-mono">₺{zone.hourlyRate.toFixed(2)}/h base</span>
        </div>
      </Card>
    )
  }

  const status = statusBadge[spot.status]
  const canBook = spot.status === "available"

  return (
    <Card className="flex h-full flex-col gap-4 border-border/60 bg-card/80 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Selected spot</p>
          <h3 className="mt-1 font-mono text-2xl font-semibold text-foreground">{spot.number}</h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">{zone.name}</p>
        </div>
        <Badge variant="outline" className={`shrink-0 ${status.className}`}>
          {status.label}
        </Badge>
      </div>

      <Separator className="bg-border/60" />

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Type</dt>
          <dd className="mt-1 flex items-center gap-1.5 text-foreground">
            <TypeIcon type={spot.type} />
            {SPOT_TYPE_LABEL[spot.type]}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Rate</dt>
          <dd className="mt-1 flex items-center gap-1.5 font-mono text-foreground">
            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
            ₺{spot.hourlyRate.toFixed(2)}/h
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs uppercase tracking-wider text-muted-foreground">Zone</dt>
          <dd className="mt-1 text-foreground">{zone.description}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-col gap-2">
        <Button
          size="lg"
          className="w-full"
          onClick={onReserve}
          disabled={!canBook}
        >
          {canBook ? "Reserve this spot" : `Unavailable · ${STATUS_LABEL[spot.status]}`}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          You won&apos;t be charged until you confirm payment.
        </p>
      </div>
    </Card>
  )
}
