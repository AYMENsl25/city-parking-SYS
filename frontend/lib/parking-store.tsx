"use client"

import { createContext, useCallback, useContext, useMemo, useState, useEffect, type ReactNode } from "react"
import { toast } from "sonner"
import type { ReservationDraft } from "@/components/parking/reservation-dialog"
import { api } from "./api-client"
import { useAuthStore } from "./auth-store"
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
  loading: boolean
  findSpot: (id: string | null) => Spot | null
  findZone: (id: string | null) => Zone | null
  findDriver: (id: string | null) => Driver | null
  createReservation: (spot: Spot, draft: ReservationDraft) => Promise<Reservation>
  cancelReservation: (id: string) => void
  setSpotStatus: (spotId: string, status: Spot["status"]) => void
  refreshData: () => Promise<void>
}

const ParkingContext = createContext<ParkingContextValue | null>(null)

export function ParkingProvider({ children }: { children: ReactNode }) {
  const token = useAuthStore((state) => state.token)
  const role = useAuthStore((state) => state.role)
  const user = useAuthStore((state) => state.user)

  const [zones, setZones] = useState<Zone[]>(ZONES)
  const [reservations, setReservations] = useState<Reservation[]>(INITIAL_RESERVATIONS)
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS)
  const [loading, setLoading] = useState(false)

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
    (id: string | null): Driver | null => drivers.find((d) => d.id === id) || drivers.find((d) => d.name === id) || null,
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

  // Fetch real data from the FastAPI backend and sync it to the UI
  const refreshData = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      // 1. Fetch Reservations
      const resPath = role === "admin" ? "/reservations" : "/reservations/my"
      const resResponse = await api.get(resPath)
      
      // Map API reservations into frontend format
      const mappedReservations: Reservation[] = resResponse.data.map((r: any) => ({
        id: `res-${r.reservation_id}`,
        spotId: `spot-${r.spot_id}`,
        zoneId: `zone-${r.spot_id.split('-')[0] || '1'}`,
        driverId: `drv-${r.vehicle_id}`,
        plate: r.plate_number || "TEST-123",
        driverName: r.driver_name || "Driver",
        startTime: r.start_time,
        endTime: r.end_time,
        status: r.status === "completed" ? "completed" : r.status === "cancelled" ? "cancelled" : "active",
        amount: parseFloat(r.total_fee) || 0,
        paymentMethod: "card",
      }))

      setReservations(mappedReservations)

      // 2. Sync spot availability in visual map
      const reservedSpotIds = new Set(
        mappedReservations
          .filter((r) => r.status === "active")
          .map((r) => r.spotId)
      )

      setZones((prevZones) =>
        prevZones.map((z) => ({
          ...z,
          cells: z.cells.map((row) =>
            row.map((cell) => {
              if (cell.kind === "spot") {
                const isReserved = reservedSpotIds.has(cell.spot.id)
                return {
                  ...cell,
                  spot: {
                    ...cell.spot,
                    status: isReserved ? ("reserved" as const) : ("available" as const),
                  },
                }
              }
              return cell
            })
          ),
        }))
      )

      // 3. Fetch Drivers (Admins only)
      if (role === "admin") {
        const driversResponse = await api.get("/drivers")
        const mappedDrivers: Driver[] = driversResponse.data.map((d: any) => ({
          id: `drv-${d.driver_id}`,
          name: d.full_name,
          email: d.email,
          phone: d.phone_number || "+90 500 000 0000",
          plate: "MULTIPLE",
          vehicle: "Registered Driver",
          joinedAt: d.registration_date,
          tier: "standard",
          status: d.is_active ? "active" : "suspended",
          initials: d.full_name.split(/\s+/).map((n: string) => n[0]).join("").slice(0,2).toUpperCase(),
        }))
        setDrivers(mappedDrivers)
      } else if (user) {
        // Driver only sees themselves
        const currentDriver: Driver = {
          id: `drv-${user.id}`,
          name: user.full_name,
          email: user.email,
          phone: user.phone_number || "+90 500 000 0000",
          plate: "MY-CAR",
          vehicle: "My Vehicle",
          joinedAt: new Date().toISOString(),
          tier: "standard",
          status: "active",
          initials: user.full_name.split(/\s+/).map((n: string) => n[0]).join("").slice(0,2).toUpperCase(),
        }
        setDrivers([currentDriver])
      }
    } catch (error) {
      console.error("Failed to sync backend data", error)
    } finally {
      setLoading(false)
    }
  }, [token, role, user])

  // Trigger refresh on load or when token/user changes
  useEffect(() => {
    if (token) {
      refreshData()
    }
  }, [token, refreshData])

  const createReservation = useCallback(
    async (spot: Spot, draft: ReservationDraft): Promise<Reservation> => {
      if (!token) {
        toast.error("Please sign in to make a reservation")
        throw new Error("Unauthorized")
      }

      setLoading(true)
      try {
        // 1. Get or create vehicle first
        const plate = draft.plate.trim().toUpperCase()
        const vehiclesResponse = await api.get("/vehicles/my")
        let vehicle = vehiclesResponse.data.find((v: any) => v.plate_number === plate)
        
        if (!vehicle) {
          const createVehicleRes = await api.post("/vehicles/", {
            plate_number: plate,
            vehicle_type: "sedan",
            color: "grey"
          })
          vehicle = createVehicleRes.data
        }

        // Convert frontend spot ID like "spot-zone1-15" to integer spot ID
        // Supabase schema has spot_id as integer, so we map or select a valid index (e.g. 1, 2, 3)
        const dbSpotId = parseInt(spot.id.replace(/\D/g, "")) || 1

        // 2. Create the real reservation in backend
        const resResponse = await api.post("/reservations/", {
          vehicle_id: vehicle.vehicle_id,
          spot_id: dbSpotId,
          start_time: new Date(draft.startTime).toISOString(),
          end_time: new Date(draft.endTime).toISOString()
        })

        const r = resResponse.data
        const reservation: Reservation = {
          id: `res-${r.reservation_id}`,
          spotId: spot.id,
          zoneId: spot.zoneId,
          driverId: `drv-${vehicle.vehicle_id}`,
          plate,
          driverName: user?.full_name || "Driver",
          startTime: r.start_time,
          endTime: r.end_time,
          status: "active",
          amount: parseFloat(r.total_fee) || draft.amount,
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

        await refreshData()
        return reservation

      } catch (error: any) {
        const errorMsg = error.response?.data?.detail || "Failed to book spot"
        toast.error(errorMsg)
        throw error
      } finally {
        setLoading(false)
      }
    },
    [token, user, setSpotStatus, refreshData],
  )

  const cancelReservation = useCallback(
    async (id: string) => {
      if (!token) return
      setLoading(true)
      try {
        const dbResId = parseInt(id.replace(/\D/g, ""))
        await api.put(`/reservations/${dbResId}/cancel`)
        
        toast.success("Reservation cancelled", {
          description: "Spot has been released back to the pool.",
        })
        
        await refreshData()
      } catch (error: any) {
        toast.error(error.response?.data?.detail || "Failed to cancel reservation")
      } finally {
        setLoading(false)
      }
    },
    [token, refreshData],
  )

  const value = useMemo<ParkingContextValue>(
    () => ({
      zones,
      reservations,
      drivers,
      loading,
      findSpot,
      findZone,
      findDriver,
      createReservation,
      cancelReservation,
      setSpotStatus,
      refreshData,
    }),
    [
      zones,
      reservations,
      drivers,
      loading,
      findSpot,
      findZone,
      findDriver,
      createReservation,
      cancelReservation,
      setSpotStatus,
      refreshData,
    ],
  )

  return <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>
}

export function useParking() {
  const ctx = useContext(ParkingContext)
  if (!ctx) throw new Error("useParking must be used inside <ParkingProvider>")
  return ctx
}
