"use client"

import { useMemo, useState } from "react"

import { StatsHeader } from "@/components/parking/stats-header"
import { ZoneTabs } from "@/components/parking/zone-tabs"
import { ParkingPlan } from "@/components/parking/parking-plan"
import { PlanLegend } from "@/components/parking/plan-legend"
import { SpotDetail } from "@/components/parking/spot-detail"
import { ZoneSummary } from "@/components/parking/zone-summary"
import { ReservationsTable } from "@/components/parking/reservations-table"
import {
  ReservationDialog,
  type ReservationDraft,
} from "@/components/parking/reservation-dialog"
import { useParking } from "@/lib/parking-store"
import type { Spot } from "@/lib/parking-data"

export default function Page() {
  const { zones, reservations, createReservation, cancelReservation } = useParking()
  const [activeZoneId, setActiveZoneId] = useState<string>(zones[0].id)
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const activeZone = useMemo(
    () => zones.find((z) => z.id === activeZoneId) ?? zones[0],
    [zones, activeZoneId],
  )

  const selectedSpot = useMemo<Spot | null>(() => {
    if (!selectedSpotId) return null
    for (const row of activeZone.cells) {
      for (const cell of row) {
        if (cell.kind === "spot" && cell.spot.id === selectedSpotId) return cell.spot
      }
    }
    return null
  }, [activeZone, selectedSpotId])

  function handleSelectZone(id: string) {
    setActiveZoneId(id)
    setSelectedSpotId(null)
  }

  async function handleConfirmReservation(draft: ReservationDraft) {
    if (!selectedSpot) return
    await createReservation(selectedSpot, draft)
    setDialogOpen(false)
  }

  const recentReservations = useMemo(() => reservations.slice(0, 6), [reservations])

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary">Live plan</p>
          <h1 className="mt-1 text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            City parking network
          </h1>
          <p className="mt-1 max-w-2xl text-pretty text-sm text-muted-foreground">
            Browse zones in real time, inspect any spot on the plan, and book in seconds.
            Reservations free the spot automatically when the window ends.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex h-2 w-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
          Updated just now
        </div>
      </div>

      <StatsHeader zones={zones} reservations={reservations} />

      <ZoneTabs zones={zones} activeZoneId={activeZoneId} onSelect={handleSelectZone} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <section aria-label="Parking plan" className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">{activeZone.name}</h2>
              <p className="text-xs text-muted-foreground">{activeZone.description}</p>
            </div>
            <PlanLegend />
          </div>

          <ParkingPlan
            zone={activeZone}
            selectedSpotId={selectedSpotId}
            onSelect={(s) => setSelectedSpotId(s.id)}
          />
        </section>

        <aside aria-label="Spot details" className="flex flex-col gap-4">
          <SpotDetail
            zone={activeZone}
            spot={selectedSpot}
            onReserve={() => setDialogOpen(true)}
          />
          <ZoneSummary zone={activeZone} />
        </aside>
      </div>

      <ReservationsTable
        reservations={recentReservations}
        zones={zones}
        onCancel={cancelReservation}
      />

      <footer className="pt-4 text-center text-xs text-muted-foreground">
        CityParking SYS · prototype dashboard · data is simulated locally
      </footer>

      <ReservationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        zone={activeZone}
        spot={selectedSpot}
        onConfirm={handleConfirmReservation}
      />
    </main>
  )
}
