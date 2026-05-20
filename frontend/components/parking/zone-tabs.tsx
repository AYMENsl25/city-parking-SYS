"use client"

import { cn } from "@/lib/utils"
import type { Zone } from "@/lib/parking-data"

type Props = {
  zones: Zone[]
  activeZoneId: string
  onSelect: (id: string) => void
}

export function ZoneTabs({ zones, activeZoneId, onSelect }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Parking zones"
      className="flex w-full snap-x gap-2 overflow-x-auto rounded-lg border border-border/60 bg-card/60 p-1.5"
    >
      {zones.map((z) => {
        const spots = z.cells.flat().filter((c) => c.kind === "spot")
        const available = spots.filter((c) => c.kind === "spot" && c.spot.status === "available").length
        const active = z.id === activeZoneId
        return (
          <button
            key={z.id}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(z.id)}
            className={cn(
              "group flex min-w-[180px] flex-1 snap-start items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors",
              active
                ? "bg-primary/15 text-foreground ring-1 ring-primary/30"
                : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{z.name}</p>
              <p className="text-[11px] text-muted-foreground">
                <span className="font-mono text-primary">{available}</span>
                <span className="opacity-70"> / {spots.length} free</span>
              </p>
            </div>
            <span
              className={cn(
                "rounded-md border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest",
                active
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/60 bg-background/40",
              )}
            >
              {z.code}
            </span>
          </button>
        )
      })}
    </div>
  )
}
