"use client"

import { useEffect, useMemo, useState } from "react"
import { Calendar, Clock, CreditCard } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import type { Spot, Zone } from "@/lib/parking-data"

export type ReservationDraft = {
  plate: string
  driverName: string
  startTime: string
  endTime: string
  paymentMethod: "card" | "wallet" | "cash"
  amount: number
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  zone: Zone | null
  spot: Spot | null
  onConfirm: (draft: ReservationDraft) => Promise<void>
}

function toLocalInput(date: Date) {
  const tz = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - tz).toISOString().slice(0, 16)
}

export function ReservationDialog({ open, onOpenChange, zone, spot, onConfirm }: Props) {
  const [plate, setPlate] = useState("")
  const [driverName, setDriverName] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<ReservationDraft["paymentMethod"]>("card")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      const now = new Date()
      const start = new Date(now.getTime() + 5 * 60000)
      const end = new Date(now.getTime() + 65 * 60000)
      setStartTime(toLocalInput(start))
      setEndTime(toLocalInput(end))
      setError(null)
    }
  }, [open])

  const hours = useMemo(() => {
    if (!startTime || !endTime) return 0
    const s = new Date(startTime).getTime()
    const e = new Date(endTime).getTime()
    if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0
    return (e - s) / 36e5
  }, [startTime, endTime])

  const amount = spot ? +(hours * spot.hourlyRate).toFixed(2) : 0

  async function handleConfirm() {
    setError(null)
    if (!spot || !zone) return
    if (!plate.trim()) return setError("Plate number is required.")
    if (!driverName.trim()) return setError("Driver name is required.")
    if (hours <= 0) return setError("End time must be after start time.")

    setSubmitting(true)
    try {
      await onConfirm({
        plate: plate.trim().toUpperCase(),
        driverName: driverName.trim(),
        startTime,
        endTime,
        paymentMethod,
        amount,
      })
      setPlate("")
      setDriverName("")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reserve a parking spot</DialogTitle>
          <DialogDescription>
            {zone && spot ? (
              <>
                Spot <span className="font-mono text-foreground">{spot.number}</span> · {zone.name}
              </>
            ) : (
              "Select a spot to continue."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="plate">Vehicle plate</Label>
            <Input
              id="plate"
              placeholder="34-AB-123"
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              autoComplete="off"
              className="font-mono uppercase"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="driver">Driver name</Label>
            <Input
              id="driver"
              placeholder="Jane Doe"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="start" className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Start
              </Label>
              <Input
                id="start"
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="end" className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> End
              </Label>
              <Input
                id="end"
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="payment" className="flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5" /> Payment method
            </Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as ReservationDraft["paymentMethod"])}
            >
              <SelectTrigger id="payment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="card">Credit / Debit card</SelectItem>
                <SelectItem value="wallet">CityWallet</SelectItem>
                <SelectItem value="cash">Pay on arrival</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator className="bg-border/60" />

          <dl className="grid gap-1.5 text-sm">
            <div className="flex items-center justify-between text-muted-foreground">
              <dt>Duration</dt>
              <dd className="font-mono text-foreground">
                {hours > 0 ? `${hours.toFixed(2)} h` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <dt>Hourly rate</dt>
              <dd className="font-mono text-foreground">
                ₺{spot ? spot.hourlyRate.toFixed(2) : "0.00"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-2 text-base">
              <dt className="font-medium text-foreground">Total</dt>
              <dd className="font-mono text-lg font-semibold text-primary">
                ₺{amount.toFixed(2)}
              </dd>
            </div>
          </dl>

          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={submitting || !spot}>
            {submitting ? (
              <>
                <Spinner className="size-4" /> Processing…
              </>
            ) : (
              <>Confirm &amp; pay ₺{amount.toFixed(2)}</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
