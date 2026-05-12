"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"
import type { ReservationDraft } from "@/components/parking/reservation-dialog"
import {
  INITIAL_DRIVERS,
  INITIAL_RESERVATIONS,
  ZONES,
  type Driver,
  type Reservation,
  type Spot,
  type Zone,
} from "@/lib/parking-data"

type ParkingContextValue = {
  zones: Zone[]
  reservations: Reservation[]
  drivers: Driver[]
  findSpot: (id: string | null) => Spot | null
  findZone: (id: string | null) => Zone | null
  findDriver: (id: string | null) => Driver | null
  createReservation: (spot: Spot, draft: ReservationDraft) => Promise<Reservation>
  cancelReservation: (id: string) => void
  setSpotStatus: (spotId: string, status: Spot["status"]) => void
}

const ParkingContext = createContext<ParkingContextValue | null>(null)

export function ParkingProvider({ children }: { children: ReactNode }) {
  const [zones, setZones] = useState<Zone[]>(ZONES)
  const [reservations, setReservations] = useState<Reservation[]>(INITIAL_RESERVATIONS)
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS)

  const findSpot = useCallback(
    (id: string | null): Spot | null => {
      if (!id) return null
      for (const z of zones) {
        for (const row of z.cells) {
          for (const cell of row) {
            if (cell.kind === "spot" && cell.spot.id === id) return cell.spot
          }
        }
      }
      return null
    },
    [zones],
  )

  const findZone = useCallback(
    (id: string | null): Zone | null => zones.find((z) => z.id === id) ?? null,
    [zones],
  )

  const findDriver = useCallback(
    (id: string | null): Driver | null => drivers.find((d) => d.id === id) ?? null,
    [drivers],
  )

  const setSpotStatus = useCallback((spotId: string, status: Spot["status"]) => {
    setZones((prev) =>
      prev.map((z) => ({
        ...z,
        cells: z.cells.map((row) =>
          row.map((cell) =>
            cell.kind === "spot" && cell.spot.id === spotId
              ? { ...cell, spot: { ...cell.spot, status } }
              : cell,
          ),
        ),
      })),
    )
  }, [])

  const createReservation = useCallback(
    async (spot: Spot, draft: ReservationDraft): Promise<Reservation> => {
      // Simulate async payment / DB transaction
      await new Promise((r) => setTimeout(r, 700))

      // Reuse an existing driver with this plate, or create a fresh one
      const plate = draft.plate.trim().toUpperCase()
      const name = draft.driverName.trim()
      let driver = drivers.find((d) => d.plate === plate)
      if (!driver) {
        const initials =
          name
            .split(/\s+/)
            .map((p) => p[0])
            .filter(Boolean)
            .slice(0, 2)
            .join("")
            .toUpperCase() || "??"
        driver = {
          id: `drv-${Math.floor(100 + Math.random() * 900)}`,
          name,
          email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@guest.app`,
          phone: "+90 500 000 00 00",
          plate,
          vehicle: "Unknown",
          joinedAt: new Date().toISOString().slice(0, 10),
          tier: "standard",
          status: "active",
          initials,
        }
        setDrivers((prev) => [driver as Driver, ...prev])
      }

      const id = `res-${Math.floor(1000 + Math.random() * 9000)}`
      const reservation: Reservation = {
        id,
        spotId: spot.id,
        zoneId: spot.zoneId,
        driverId: driver.id,
        plate,
        driverName: name,
        startTime: new Date(draft.startTime).toISOString(),
        endTime: new Date(draft.endTime).toISOString(),
        status: "active",
        amount: draft.amount,
        paymentMethod: draft.paymentMethod,
      }

      setReservations((prev) => [reservation, ...prev])
      setSpotStatus(spot.id, "reserved")

      toast.success("Reservation confirmed", {
        description: `Spot ${spot.number} held until ${new Date(draft.endTime).toLocaleTimeString(
          undefined,
          { hour: "numeric", minute: "2-digit" },
        )}`,
      })

      return reservation
    },
    [drivers, setSpotStatus],
  )

  const cancelReservation = useCallback(
    (id: string) => {
      const target = reservations.find((r) => r.id === id)
      if (!target || target.status !== "active") return
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "cancelled", amount: 0 } : r)),
      )
      setSpotStatus(target.spotId, "available")
      toast("Reservation cancelled", {
        description: "Spot has been released back to the pool.",
      })
    },
    [reservations, setSpotStatus],
  )

  const value = useMemo<ParkingContextValue>(
    () => ({
      zones,
      reservations,
      drivers,
      findSpot,
      findZone,
      findDriver,
      createReservation,
      cancelReservation,
      setSpotStatus,
    }),
    [
      zones,
      reservations,
      drivers,
      findSpot,
      findZone,
      findDriver,
      createReservation,
      cancelReservation,
      setSpotStatus,
    ],
  )

  return <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>
}

export function useParking() {
  const ctx = useContext(ParkingContext)
  if (!ctx) throw new Error("useParking must be used inside <ParkingProvider>")
  return ctx
}
