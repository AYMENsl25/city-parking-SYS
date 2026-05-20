"use client"

import { useMemo, useState } from "react"
import {
  Car,
  Crown,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useParking } from "@/lib/parking-store"
import type { Driver, DriverTier } from "@/lib/parking-data"

const TIER_META: Record<
  DriverTier,
  { label: string; icon: React.ReactNode; className: string }
> = {
  standard: {
    label: "Standard",
    icon: <ShieldCheck className="h-3 w-3" />,
    className: "border-border bg-muted text-muted-foreground",
  },
  plus: {
    label: "Plus",
    icon: <Crown className="h-3 w-3" />,
    className: "border-primary/40 bg-primary/15 text-primary",
  },
  fleet: {
    label: "Fleet",
    icon: <Truck className="h-3 w-3" />,
    className: "border-accent/40 bg-accent/15 text-accent",
  },
}

export default function DriversPage() {
  const { drivers, reservations } = useParking()
  const [query, setQuery] = useState("")
  const [tier, setTier] = useState<"all" | DriverTier>("all")

  // Build per-driver stats from reservations
  const stats = useMemo(() => {
    const map = new Map<
      string,
      { count: number; spend: number; lastSeen: string | null; active: number }
    >()
    for (const r of reservations) {
      const cur = map.get(r.driverId) ?? { count: 0, spend: 0, lastSeen: null, active: 0 }
      cur.count += 1
      if (r.status !== "cancelled") cur.spend += r.amount
      if (r.status === "active") cur.active += 1
      if (!cur.lastSeen || new Date(r.startTime) > new Date(cur.lastSeen)) {
        cur.lastSeen = r.startTime
      }
      map.set(r.driverId, cur)
    }
    return map
  }, [reservations])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return drivers.filter((d) => {
      if (tier !== "all" && d.tier !== tier) return false
      if (!q) return true
      return (
        d.name.toLowerCase().includes(q) ||
        d.email.toLowerCase().includes(q) ||
        d.plate.toLowerCase().includes(q) ||
        d.vehicle.toLowerCase().includes(q)
      )
    })
  }, [drivers, query, tier])

  const totals = useMemo(() => {
    const active = drivers.filter((d) => d.status === "active").length
    const fleet = drivers.filter((d) => d.tier === "fleet").length
    const plus = drivers.filter((d) => d.tier === "plus").length
    return { total: drivers.length, active, fleet, plus }
  }, [drivers])

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary">Network</p>
          <h1 className="mt-1 text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Drivers
          </h1>
          <p className="mt-1 max-w-2xl text-pretty text-sm text-muted-foreground">
            Everyone who&apos;s parked with CityParking. Look up plates, track lifetime spend and
            spot fleet accounts at a glance.
          </p>
        </div>
        <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary md:self-start">
          <Users className="h-3 w-3" />
          {totals.total} total
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Total drivers" value={totals.total} />
        <MiniStat label="Active" value={totals.active} />
        <MiniStat label="Plus members" value={totals.plus} />
        <MiniStat label="Fleet accounts" value={totals.fleet} />
      </div>

      <Card className="border-border/60 bg-card/80 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, plate, email or vehicle"
              className="h-9 pl-9"
            />
          </div>
          <Select value={tier} onValueChange={(v) => setTier(v as typeof tier)}>
            <SelectTrigger className="h-9 sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tiers</SelectItem>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="plus">Plus</SelectItem>
              <SelectItem value="fleet">Fleet</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((driver) => (
          <DriverCard
            key={driver.id}
            driver={driver}
            stats={
              stats.get(driver.id) ?? {
                count: 0,
                spend: 0,
                lastSeen: null,
                active: 0,
              }
            }
          />
        ))}
        {filtered.length === 0 && (
          <Card className="col-span-full flex flex-col items-center justify-center gap-2 border-dashed border-border/70 bg-background/40 py-12 text-center">
            <Users className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">No drivers found</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              Try a different search term or tier.
            </p>
          </Card>
        )}
      </div>
    </main>
  )
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="border-border/60 bg-card/80 p-4">
      <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-foreground">{value}</p>
    </Card>
  )
}

function DriverCard({
  driver,
  stats,
}: {
  driver: Driver
  stats: { count: number; spend: number; lastSeen: string | null; active: number }
}) {
  const tier = TIER_META[driver.tier]
  return (
    <Card className="flex flex-col gap-4 border-border/60 bg-card/80 p-5 transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-11 w-11">
            <AvatarFallback className="bg-primary/15 text-sm font-semibold text-primary">
              {driver.initials}
            </AvatarFallback>
          </Avatar>
          <div className="leading-tight">
            <p className="font-medium text-foreground">{driver.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{driver.plate}</p>
          </div>
        </div>
        <Badge variant="outline" className={tier.className}>
          {tier.icon}
          {tier.label}
        </Badge>
      </div>

      <div className="space-y-1.5 text-xs">
        <p className="flex items-center gap-2 text-muted-foreground">
          <Car className="h-3.5 w-3.5" />
          {driver.vehicle}
        </p>
        <p className="flex items-center gap-2 text-muted-foreground">
          <Mail className="h-3.5 w-3.5" />
          <span className="truncate">{driver.email}</span>
        </p>
        <p className="flex items-center gap-2 text-muted-foreground">
          <Phone className="h-3.5 w-3.5" />
          {driver.phone}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/60 bg-background/40 p-3">
        <StatBlock label="Trips" value={stats.count.toString()} />
        <StatBlock
          label="Spend"
          value={stats.spend > 0 ? `₺${stats.spend.toFixed(0)}` : "—"}
        />
        <StatBlock label="Active" value={stats.active.toString()} highlight={stats.active > 0} />
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Joined {new Date(driver.joinedAt).toLocaleDateString(undefined, {
          month: "short",
          year: "numeric",
        })}</span>
        {driver.status === "suspended" ? (
          <Badge variant="outline" className="border-destructive/40 bg-destructive/10 text-destructive">
            Suspended
          </Badge>
        ) : (
          <span className="flex items-center gap-1 text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Active
          </span>
        )}
      </div>
    </Card>
  )
}

function StatBlock({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="text-center">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p
        className={`mt-0.5 font-mono text-sm font-semibold ${
          highlight ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  )
}
