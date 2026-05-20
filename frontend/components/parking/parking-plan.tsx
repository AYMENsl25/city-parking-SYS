"use client"

import {
  Accessibility,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  DoorOpen,
  LogOut,
  TreePine,
  Zap,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { Cell, Spot, Zone } from "@/lib/parking-data"

type Props = {
  zone: Zone
  selectedSpotId: string | null
  onSelect: (spot: Spot) => void
}

const statusClasses: Record<
  Spot["status"],
  { bg: string; border: string; text: string; hover: string }
> = {
  available: {
    bg: "bg-primary/15",
    border: "border-primary/60",
    text: "text-primary",
    hover: "hover:bg-primary/25",
  },
  reserved: {
    bg: "bg-accent/15",
    border: "border-accent/60",
    text: "text-accent",
    hover: "hover:bg-accent/25",
  },
  occupied: {
    bg: "bg-destructive/15",
    border: "border-destructive/50",
    text: "text-destructive",
    hover: "",
  },
  "out-of-service": {
    bg: "bg-muted",
    border: "border-border",
    text: "text-muted-foreground",
    hover: "",
  },
}

function SpotCell({
  spot,
  selected,
  onSelect,
}: {
  spot: Spot
  selected: boolean
  onSelect: (s: Spot) => void
}) {
  const c = statusClasses[spot.status]
  const interactive = spot.status === "available"
  const trailing = spot.number.split("-").pop() ?? spot.number

  return (
    <button
      type="button"
      onClick={() => onSelect(spot)}
      aria-label={`Spot ${spot.number}, ${spot.status}`}
      aria-pressed={selected}
      className={cn(
        "group relative flex h-full w-full items-center justify-center rounded-md border text-[10px] font-medium transition-all",
        c.bg,
        c.border,
        c.text,
        interactive ? c.hover + " cursor-pointer" : "cursor-default opacity-90",
        selected && "ring-2 ring-offset-2 ring-offset-card ring-primary scale-[1.04] shadow-lg shadow-primary/20",
      )}
    >
      <span className="font-mono leading-none">{trailing}</span>
      {spot.type === "ev" && (
        <Zap className="absolute right-0.5 top-0.5 h-2.5 w-2.5" aria-hidden="true" />
      )}
      {spot.type === "accessible" && (
        <Accessibility className="absolute right-0.5 top-0.5 h-2.5 w-2.5" aria-hidden="true" />
      )}
      {spot.type === "compact" && (
        <span className="absolute left-0.5 top-0.5 font-mono text-[7px] uppercase opacity-70">c</span>
      )}
    </button>
  )
}

function AisleCell({ arrow }: { arrow?: "up" | "down" | "left" | "right" }) {
  const Icon =
    arrow === "up" ? ArrowUp : arrow === "down" ? ArrowDown : arrow === "left" ? ArrowLeft : arrow === "right" ? ArrowRight : null

  return (
    <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
      {Icon ? <Icon className="h-3 w-3" /> : <span className="h-px w-3/4 border-t border-dashed border-border" />}
    </div>
  )
}

function CellRenderer({
  cell,
  selectedSpotId,
  onSelect,
}: {
  cell: Cell
  selectedSpotId: string | null
  onSelect: (spot: Spot) => void
}) {
  switch (cell.kind) {
    case "spot":
      return (
        <SpotCell
          spot={cell.spot}
          selected={selectedSpotId === cell.spot.id}
          onSelect={onSelect}
        />
      )
    case "aisle":
      return <AisleCell arrow={cell.arrow} />
    case "entrance":
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-md border border-dashed border-primary/50 bg-primary/5 text-[8px] uppercase tracking-wider text-primary">
          <DoorOpen className="h-3 w-3" aria-hidden="true" />
          <span className="mt-0.5">In</span>
        </div>
      )
    case "exit":
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-md border border-dashed border-accent/50 bg-accent/5 text-[8px] uppercase tracking-wider text-accent">
          <LogOut className="h-3 w-3" aria-hidden="true" />
          <span className="mt-0.5">Out</span>
        </div>
      )
    case "tree":
      return (
        <div className="flex h-full w-full items-center justify-center text-emerald-400/70">
          <TreePine className="h-4 w-4" aria-hidden="true" />
        </div>
      )
    case "label":
      return (
        <div className="flex h-full w-full items-center justify-center text-[9px] uppercase tracking-widest text-muted-foreground">
          {cell.text}
        </div>
      )
    default:
      return <div className="h-full w-full" />
  }
}

export function ParkingPlan({ zone, selectedSpotId, onSelect }: Props) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-border/60 bg-background/40 bg-plan-grid p-4 sm:p-6">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />

      <div
        className="relative mx-auto grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${zone.cols}, minmax(1.75rem, 1fr))`,
          gridAutoRows: "1.75rem",
          maxWidth: `${zone.cols * 2.5}rem`,
          minWidth: `${zone.cols * 1.75}rem`,
        }}
      >
        {zone.cells.flat().map((cell, idx) => (
          <CellRenderer key={idx} cell={cell} selectedSpotId={selectedSpotId} onSelect={onSelect} />
        ))}
      </div>

      {/* Compass / scale marker */}
      <div className="pointer-events-none absolute bottom-2 right-3 flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground/70">
        <span className="font-mono">N</span>
        <ArrowUp className="h-3 w-3" />
        <span className="ml-2">scale ~ 1 cell · 2.5m</span>
      </div>
    </div>
  )
}
