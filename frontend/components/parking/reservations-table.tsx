"use client"

import { Ban } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Reservation, Zone } from "@/lib/parking-data"

type Props = {
  reservations: Reservation[]
  zones: Zone[]
  onCancel: (id: string) => void
}

const statusStyles: Record<Reservation["status"], string> = {
  active: "border-primary/40 bg-primary/15 text-primary",
  completed: "border-border bg-muted text-muted-foreground",
  cancelled: "border-destructive/40 bg-destructive/10 text-destructive",
}

function fmtTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function ReservationsTable({ reservations, zones, onCancel }: Props) {
  return (
    <Card className="overflow-hidden border-border/60 bg-card/80">
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Recent reservations</h2>
          <p className="text-xs text-muted-foreground">Live stream across all zones</p>
        </div>
        <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
          {reservations.filter((r) => r.status === "active").length} active
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border/60 hover:bg-transparent">
              <TableHead>Reservation</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Plate</TableHead>
              <TableHead>Zone</TableHead>
              <TableHead>Time Window</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reservations.map((r) => {
              const zone = zones.find((z) => z.id === r.zoneId)
              return (
                <TableRow key={r.id} className="border-border/60">
                  <TableCell className="font-mono text-xs">{r.id}</TableCell>
                  <TableCell className="font-medium">{r.driverName}</TableCell>
                  <TableCell className="font-mono text-xs">{r.plate}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{zone?.name ?? "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {fmtTime(r.startTime)} → {fmtTime(r.endTime)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {r.amount > 0 ? `₺${r.amount.toFixed(2)}` : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusStyles[r.status]}>
                      {r.status === "active" ? "Active" : r.status === "completed" ? "Completed" : "Cancelled"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {r.status === "active" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onCancel(r.id)}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}
