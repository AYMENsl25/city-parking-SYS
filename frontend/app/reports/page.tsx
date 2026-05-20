"use client"

import { useMemo } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts"
import { ArrowDownRight, ArrowUpRight, BarChart3, Clock, DollarSign, ParkingCircle } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { useParking } from "@/lib/parking-store"
import { SPOT_TYPE_LABEL, type SpotType } from "@/lib/parking-data"

export default function ReportsPage() {
  const { zones, reservations, drivers } = useParking()

  // --- Aggregates --------------------------------------------------------
  const totals = useMemo(() => {
    const realized = reservations
      .filter((r) => r.status !== "cancelled")
      .reduce((s, r) => s + r.amount, 0)
    const active = reservations.filter((r) => r.status === "active").length
    const completed = reservations.filter((r) => r.status === "completed").length
    const cancelled = reservations.filter((r) => r.status === "cancelled").length
    const totalSpots = zones.reduce(
      (s, z) =>
        s +
        z.cells.reduce((rs, row) => rs + row.filter((c) => c.kind === "spot").length, 0),
      0,
    )
    const occupied = zones.reduce(
      (s, z) =>
        s +
        z.cells.reduce(
          (rs, row) =>
            rs +
            row.filter(
              (c) =>
                c.kind === "spot" &&
                (c.spot.status === "occupied" || c.spot.status === "reserved"),
            ).length,
          0,
        ),
      0,
    )
    const utilization = totalSpots ? Math.round((occupied / totalSpots) * 100) : 0
    return { realized, active, completed, cancelled, totalSpots, occupied, utilization }
  }, [zones, reservations])

  // --- Revenue over last 7 days -----------------------------------------
  const revenueSeries = useMemo(() => {
    const days: { date: Date; key: string; label: string }[] = []
    const today = new Date()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      d.setHours(0, 0, 0, 0)
      days.push({
        date: d,
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
      })
    }
    const byKey = new Map(days.map((d) => [d.key, { ...d, revenue: 0, count: 0 }]))
    for (const r of reservations) {
      if (r.status === "cancelled") continue
      const key = new Date(r.startTime).toISOString().slice(0, 10)
      const bucket = byKey.get(key)
      if (bucket) {
        bucket.revenue += r.amount
        bucket.count += 1
      }
    }
    return Array.from(byKey.values())
  }, [reservations])

  const weekRevenue = revenueSeries.reduce((s, d) => s + d.revenue, 0)
  const prevWeekRevenue = Math.max(1, weekRevenue * 0.78) // simulated baseline
  const weekDelta = Math.round(((weekRevenue - prevWeekRevenue) / prevWeekRevenue) * 100)

  // --- Occupancy by zone -------------------------------------------------
  const zoneStats = useMemo(() => {
    return zones.map((z) => {
      let spots = 0
      let occupied = 0
      let reserved = 0
      let available = 0
      let revenue = 0
      for (const row of z.cells) {
        for (const c of row) {
          if (c.kind !== "spot") continue
          spots += 1
          if (c.spot.status === "occupied") occupied += 1
          else if (c.spot.status === "reserved") reserved += 1
          else if (c.spot.status === "available") available += 1
        }
      }
      for (const r of reservations) {
        if (r.zoneId === z.id && r.status !== "cancelled") revenue += r.amount
      }
      return {
        id: z.id,
        name: z.name,
        spots,
        occupied,
        reserved,
        available,
        revenue,
        utilization: spots ? Math.round(((occupied + reserved) / spots) * 100) : 0,
      }
    })
  }, [zones, reservations])

  // --- Spot type distribution --------------------------------------------
  const typeMix = useMemo(() => {
    const counts: Record<SpotType, number> = {
      standard: 0,
      compact: 0,
      ev: 0,
      accessible: 0,
    }
    for (const z of zones) {
      for (const row of z.cells) {
        for (const c of row) {
          if (c.kind === "spot") counts[c.spot.type] += 1
        }
      }
    }
    return (Object.keys(counts) as SpotType[]).map((t) => ({
      type: t,
      label: SPOT_TYPE_LABEL[t],
      value: counts[t],
    }))
  }, [zones])

  // --- Top drivers -------------------------------------------------------
  const topDrivers = useMemo(() => {
    const map = new Map<string, { spend: number; trips: number }>()
    for (const r of reservations) {
      if (r.status === "cancelled") continue
      const cur = map.get(r.driverId) ?? { spend: 0, trips: 0 }
      cur.spend += r.amount
      cur.trips += 1
      map.set(r.driverId, cur)
    }
    return drivers
      .map((d) => ({ driver: d, ...(map.get(d.id) ?? { spend: 0, trips: 0 }) }))
      .filter((d) => d.trips > 0)
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 5)
  }, [drivers, reservations])

  // --- Chart configs -----------------------------------------------------
  const revenueConfig = {
    revenue: { label: "Revenue", color: "var(--chart-1)" },
  } satisfies ChartConfig

  const zoneConfig = {
    occupied: { label: "Occupied", color: "var(--chart-1)" },
    reserved: { label: "Reserved", color: "var(--chart-2)" },
    available: { label: "Available", color: "var(--chart-3)" },
  } satisfies ChartConfig

  const typeConfig: ChartConfig = {
    standard: { label: "Standard", color: "var(--chart-1)" },
    compact: { label: "Compact", color: "var(--chart-2)" },
    ev: { label: "EV", color: "var(--chart-3)" },
    accessible: { label: "Accessible", color: "var(--chart-4)" },
  }

  const typeColors: Record<SpotType, string> = {
    standard: "var(--chart-1)",
    compact: "var(--chart-2)",
    ev: "var(--chart-3)",
    accessible: "var(--chart-4)",
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary">Insights</p>
          <h1 className="mt-1 text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Reports
          </h1>
          <p className="mt-1 max-w-2xl text-pretty text-sm text-muted-foreground">
            Revenue, occupancy and top performers across the CityParking network.
          </p>
        </div>
        <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary md:self-start">
          <Clock className="h-3 w-3" />
          Last 7 days
        </Badge>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={<DollarSign className="h-4 w-4" />}
          label="Weekly revenue"
          value={`₺${weekRevenue.toFixed(2)}`}
          delta={weekDelta}
        />
        <Kpi
          icon={<BarChart3 className="h-4 w-4" />}
          label="Reservations"
          value={(totals.active + totals.completed).toString()}
          delta={12}
        />
        <Kpi
          icon={<ParkingCircle className="h-4 w-4" />}
          label="Utilization"
          value={`${totals.utilization}%`}
          delta={-4}
        />
        <Kpi
          icon={<Clock className="h-4 w-4" />}
          label="Cancellation rate"
          value={`${Math.round(
            (totals.cancelled / Math.max(1, reservations.length)) * 100,
          )}%`}
          delta={-2}
          invertDelta
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Revenue trend */}
        <Card className="border-border/60 bg-card/80 p-5 lg:col-span-2">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Revenue this week</h2>
              <p className="text-xs text-muted-foreground">
                Daily realized revenue from completed and active reservations.
              </p>
            </div>
            <p className="font-mono text-xl font-semibold text-foreground">
              ₺{weekRevenue.toFixed(2)}
            </p>
          </div>
          <ChartContainer config={revenueConfig} className="h-64 w-full">
            <LineChart data={revenueSeries} margin={{ left: 8, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                stroke="var(--muted-foreground)"
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={36}
                stroke="var(--muted-foreground)"
                fontSize={11}
                tickFormatter={(v) => `₺${v}`}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => [`₺${Number(value).toFixed(2)}`, "Revenue"]}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="var(--color-revenue)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "var(--color-revenue)" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>
        </Card>

        {/* Spot type mix */}
        <Card className="border-border/60 bg-card/80 p-5">
          <h2 className="text-sm font-semibold text-foreground">Spot type mix</h2>
          <p className="text-xs text-muted-foreground">Network composition by type.</p>
          <ChartContainer config={typeConfig} className="mx-auto mt-2 aspect-square h-52">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="label" />} />
              <Pie
                data={typeMix}
                dataKey="value"
                nameKey="label"
                innerRadius={48}
                outerRadius={78}
                paddingAngle={2}
                strokeWidth={0}
              >
                {typeMix.map((entry) => (
                  <Cell key={entry.type} fill={typeColors[entry.type]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <ul className="mt-2 space-y-1.5 text-xs">
            {typeMix.map((t) => (
              <li key={t.type} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: typeColors[t.type] }}
                    aria-hidden="true"
                  />
                  {t.label}
                </span>
                <span className="font-mono text-foreground">{t.value}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Zone occupancy */}
        <Card className="border-border/60 bg-card/80 p-5 lg:col-span-2">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Occupancy by zone</h2>
              <p className="text-xs text-muted-foreground">
                Current state of every spot, broken down by zone.
              </p>
            </div>
          </div>
          <ChartContainer config={zoneConfig} className="h-64 w-full">
            <BarChart data={zoneStats} margin={{ left: 8, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                stroke="var(--muted-foreground)"
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={28}
                stroke="var(--muted-foreground)"
                fontSize={11}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="available" stackId="a" fill="var(--color-available)" radius={[0, 0, 0, 0]} />
              <Bar dataKey="reserved" stackId="a" fill="var(--color-reserved)" />
              <Bar dataKey="occupied" stackId="a" fill="var(--color-occupied)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>

          <div className="mt-4 space-y-2.5">
            {zoneStats.map((z) => (
              <div key={z.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{z.name}</span>
                  <span className="text-muted-foreground">
                    <span className="font-mono text-foreground">{z.utilization}%</span> · {z.spots} spots ·{" "}
                    <span className="font-mono text-foreground">₺{z.revenue.toFixed(0)}</span>
                  </span>
                </div>
                <Progress value={z.utilization} className="h-1.5" />
              </div>
            ))}
          </div>
        </Card>

        {/* Top drivers */}
        <Card className="border-border/60 bg-card/80 p-5">
          <h2 className="text-sm font-semibold text-foreground">Top drivers</h2>
          <p className="text-xs text-muted-foreground">By realized spend in the network.</p>
          <ol className="mt-4 space-y-3">
            {topDrivers.length === 0 ? (
              <li className="rounded-md border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
                No reservations recorded yet.
              </li>
            ) : (
              topDrivers.map((row, i) => (
                <li key={row.driver.id} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[11px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
                      {row.driver.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-sm font-medium text-foreground">{row.driver.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.trips} trips · {row.driver.plate}
                    </p>
                  </div>
                  <p className="font-mono text-sm font-semibold text-foreground">
                    ₺{row.spend.toFixed(2)}
                  </p>
                </li>
              ))
            )}
          </ol>
        </Card>
      </div>
    </main>
  )
}

function Kpi({
  icon,
  label,
  value,
  delta,
  invertDelta,
}: {
  icon: React.ReactNode
  label: string
  value: string
  delta: number
  invertDelta?: boolean
}) {
  const positive = invertDelta ? delta <= 0 : delta >= 0
  return (
    <Card className="border-border/60 bg-card/80 p-4">
      <div className="flex items-center justify-between">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary"
          aria-hidden="true"
        >
          {icon}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
            positive
              ? "bg-primary/10 text-primary"
              : "bg-destructive/10 text-destructive"
          }`}
        >
          {positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {Math.abs(delta)}%
        </span>
      </div>
      <p className="mt-3 text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-foreground">{value}</p>
    </Card>
  )
}
