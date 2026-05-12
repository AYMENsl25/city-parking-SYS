"use client"

import { useMemo, useState } from "react"
import {
  CalendarCheck,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { ReservationsTable } from "@/components/parking/reservations-table"
import {
  ReservationDialog,
  type ReservationDraft,
} from "@/components/parking/reservation-dialog"
import { useParking } from "@/lib/parking-store"
import type { Reservation, Spot, Zone } from "@/lib/parking-data"

type StatusFilter = "all" | Reservation["status"]

export default function ReservationsPage() {
  const { zones, reservations, createReservation, cancelReservation } = useParking()

  const [status, setStatus] = useState<StatusFilter>("all")
  const [zoneFilter, setZoneFilter] = useState<string>("all")
  const [query, setQuery] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newSpot, setNewSpot] = useState<Spot | null>(null)
  const [newZone, setNewZone] = useState<Zone | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reservations.filter((r) => {
      if (status !== "all" && r.status !== status) return false
      if (zoneFilter !== "all" && r.zoneId !== zoneFilter) return false
      if (!q) return true
      return (
        r.id.toLowerCase().includes(q) ||
        r.plate.toLowerCase().includes(q) ||
        r.driverName.toLowerCase().includes(q)
      )
    })
  }, [reservations, status, zoneFilter, query])

  const counts = useMemo(() => {
    return {
      all: reservations.length,
      active: reservations.filter((r) => r.status === "active").length,
      completed: reservations.filter((r) => r.status === "completed").length,
      cancelled: reservations.filter((r) => r.status === "cancelled").length,
    }
  }, [reservations])

  const totals = useMemo(() => {
    const active = reservations.filter((r) => r.status === "active")
    const today = reservations.filter((r) => {
      const d = new Date(r.startTime)
      const now = new Date()
      return d.toDateString() === now.toDateString()
    })
    const revenue = reservations
      .filter((r) => r.status !== "cancelled")
      .reduce((sum, r) => sum + r.amount, 0)
    return {
      activeCount: active.length,
      todayCount: today.length,
      revenue,
    }
  }, [reservations])

  function openNewReservation() {
    // Find the first available spot to pre-select
    for (const z of zones) {
      for (const row of z.cells) {
        for (const cell of row) {
          if (cell.kind === "spot" && cell.spot.status === "available") {
            setNewSpot(cell.spot)
            setNewZone(z)
            setDialogOpen(true)
            return
          }
        }
      }
    }
  }

  async function handleConfirm(draft: ReservationDraft) {
    if (!newSpot) return
    await createReservation(newSpot, draft)
    setDialogOpen(false)
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary">Bookings</p>
          <h1 className="mt-1 text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Reservations
          </h1>
          <p className="mt-1 max-w-2xl text-pretty text-sm text-muted-foreground">
            Search, filter and manage every reservation across the city network.
          </p>
        </div>
        <Button onClick={openNewReservation} className="md:self-start">
          <Plus className="h-4 w-4" />
          New reservation
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Active now"
          value={totals.activeCount.toString()}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone="primary"
        />
        <StatCard
          label="Booked today"
          value={totals.todayCount.toString()}
          icon={<Sparkles className="h-4 w-4" />}
          tone="accent"
        />
        <StatCard
          label="Realized revenue"
          value={`₺${totals.revenue.toFixed(2)}`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="muted"
        />
      </div>

      <Card className="border-border/60 bg-card/80 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
            <TabsList>
              <TabsTrigger value="all">
                All <Badge variant="secondary" className="ml-2 h-5 px-1.5">{counts.all}</Badge>
              </TabsTrigger>
              <TabsTrigger value="active">
                Active <Badge variant="secondary" className="ml-2 h-5 px-1.5">{counts.active}</Badge>
              </TabsTrigger>
              <TabsTrigger value="completed">
                Completed <Badge variant="secondary" className="ml-2 h-5 px-1.5">{counts.completed}</Badge>
              </TabsTrigger>
              <TabsTrigger value="cancelled">
                Cancelled <Badge variant="secondary" className="ml-2 h-5 px-1.5">{counts.cancelled}</Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search id, plate or driver"
                className="h-9 w-full pl-9 sm:w-64"
              />
            </div>
            <Select value={zoneFilter} onValueChange={setZoneFilter}>
              <SelectTrigger className="h-9 w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All zones</SelectItem>
                {zones.map((z) => (
                  <SelectItem key={z.id} value={z.id}>
                    {z.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 border-dashed border-border/70 bg-background/40 py-12 text-center">
          <XCircle className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">No reservations match</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Try clearing the search or switching the status / zone filter.
          </p>
        </Card>
      ) : (
        <ReservationsTable
          reservations={filtered}
          zones={zones}
          onCancel={cancelReservation}
        />
      )}

      <ReservationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        zone={newZone}
        spot={newSpot}
        onConfirm={handleConfirm}
      />
    </main>
  )
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone: "primary" | "accent" | "muted"
}) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    accent: "bg-accent/15 text-accent",
    muted: "bg-muted text-muted-foreground",
  }
  return (
    <Card className="flex items-center gap-3 border-border/60 bg-card/80 p-4">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-md ${tones[tone]}`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="leading-tight">
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
        <p className="font-mono text-lg font-semibold text-foreground">{value}</p>
      </div>
    </Card>
  )
}
