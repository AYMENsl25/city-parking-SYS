// Domain types and mock seed data for CityParking SYS.
// In a real deployment these come from Supabase; here we keep everything
// in memory so the UI is fully interactive without a backend.

export type SpotStatus = "available" | "reserved" | "occupied" | "out-of-service"
export type SpotType = "standard" | "compact" | "ev" | "accessible"

export type Spot = {
  id: string
  number: string
  type: SpotType
  status: SpotStatus
  hourlyRate: number
  zoneId: string
}

export type Cell =
  | { kind: "spot"; spot: Spot }
  | { kind: "aisle"; arrow?: "up" | "down" | "left" | "right" }
  | { kind: "entrance"; label?: string }
  | { kind: "exit"; label?: string }
  | { kind: "label"; text: string }
  | { kind: "tree" }
  | { kind: "empty" }

export type Zone = {
  id: string
  name: string
  code: string
  description: string
  hourlyRate: number
  cols: number
  rows: number
  cells: Cell[][]
}

export type DriverTier = "standard" | "plus" | "fleet"

export type Driver = {
  id: string
  name: string
  email: string
  phone: string
  plate: string
  vehicle: string
  joinedAt: string
  tier: DriverTier
  status: "active" | "suspended"
  initials: string
}

export type Reservation = {
  id: string
  spotId: string
  zoneId: string
  driverId: string
  plate: string
  driverName: string
  startTime: string
  endTime: string
  status: "active" | "completed" | "cancelled"
  amount: number
  paymentMethod: "card" | "wallet" | "cash"
}

// --- Helpers -----------------------------------------------------------------

function pickType(idx: number): SpotType {
  if (idx % 17 === 0) return "accessible"
  if (idx % 11 === 0) return "ev"
  if (idx % 7 === 0) return "compact"
  return "standard"
}

function pickStatus(seed: number): SpotStatus {
  const r = (seed * 9301 + 49297) % 233280
  const n = r / 233280
  if (n < 0.55) return "available"
  if (n < 0.8) return "reserved"
  if (n < 0.95) return "occupied"
  return "out-of-service"
}

let spotCounter = 0
function makeSpot(zoneId: string, prefix: string, rate: number, seedOffset: number): Spot {
  spotCounter += 1
  const idx = spotCounter
  const type = pickType(idx)
  const status = pickStatus(idx + seedOffset)
  const number = `${prefix}-${String(idx).padStart(3, "0")}`
  return {
    id: `spot-${zoneId}-${idx}`,
    number,
    type,
    status,
    hourlyRate: rate + (type === "ev" ? 1.5 : 0) + (type === "accessible" ? -0.5 : 0),
    zoneId,
  }
}

function buildZone(opts: {
  id: string
  name: string
  code: string
  description: string
  hourlyRate: number
  layout: string
  seedOffset?: number
}): Zone {
  const lines = opts.layout
    .split("\n")
    .map((l) => l.replace(/\s+/g, ""))
    .filter(Boolean)
  const rows = lines.length
  const cols = Math.max(...lines.map((l) => l.length))

  const cells: Cell[][] = lines.map((line) =>
    Array.from({ length: cols }).map((_, c): Cell => {
      const ch = line[c] ?? "_"
      switch (ch) {
        case "S":
          return { kind: "spot", spot: makeSpot(opts.id, opts.code, opts.hourlyRate, opts.seedOffset ?? 0) }
        case ".":
          return { kind: "aisle" }
        case ">":
          return { kind: "aisle", arrow: "right" }
        case "<":
          return { kind: "aisle", arrow: "left" }
        case "^":
          return { kind: "aisle", arrow: "up" }
        case "v":
          return { kind: "aisle", arrow: "down" }
        case "E":
          return { kind: "entrance", label: "Entrance" }
        case "X":
          return { kind: "exit", label: "Exit" }
        case "T":
          return { kind: "tree" }
        default:
          return { kind: "empty" }
      }
    }),
  )

  return {
    id: opts.id,
    name: opts.name,
    code: opts.code,
    description: opts.description,
    hourlyRate: opts.hourlyRate,
    rows,
    cols,
    cells,
  }
}

// --- Zone layouts ------------------------------------------------------------

export const ZONES: Zone[] = [
  buildZone({
    id: "downtown",
    name: "Kızılay Meydanı",
    code: "KZ",
    description: "Şehir merkezi · Ana Cadde ve Belediye Kütüphanesi yakınında açık otopark.",
    hourlyRate: 45.0,
    seedOffset: 3,
    layout: `
      E_________X
      SSSSSSSSSSS
      >>>>>>>>>>>
      SSSSSSSSSSS
      SSSSSSSSSSS
      <<<<<<<<<<<
      SSSSSSSSSSS
      SSSSSSSSSSS
      >>>>>>>>>>>
      SSSSSSSSSSS
    `,
  }),
  buildZone({
    id: "riverside",
    name: "Galataport Otoparkı",
    code: "GP",
    description: "Sahil şeridinde yer alan çok katlı kapalı otopark.",
    hourlyRate: 30.0,
    seedOffset: 11,
    layout: `
      _E_______X_
      SSSSS_SSSSS
      >>>>>_<<<<<
      SSSSS_SSSSS
      SSSSS_SSSSS
      <<<<<_>>>>>
      SSSSS_SSSSS
      SSSSS_SSSSS
      >>>>>_<<<<<
      SSSSS_SSSSS
    `,
  }),
  buildZone({
    id: "marina",
    name: "Pendik Marina",
    code: "PM",
    description: "Marina, plaj erişimi ve sosyal alanlara hizmet veren dönemsel otopark.",
    hourlyRate: 55.0,
    seedOffset: 23,
    layout: `
      E___T____X_
      SSSSSSSSSS_
      >>>>>>>>>>_
      SSSSSSSSSS_
      T_________T
      <<<<<<<<<<_
      SSSSSSSSSS_
      SSSSSSSSSS_
      >>>>>>>>>>_
      SSSSSSSSSS_
    `,
  }),
  buildZone({
    id: "civic",
    name: "Belediye Sarayı",
    code: "BS",
    description: "Belediye binasının altında yer alan yer altı otoparkı — kısa ziyaretler için ideal.",
    hourlyRate: 25.0,
    seedOffset: 37,
    layout: `
      _E______X__
      SSSSSSSSSSS
      <<<<<<<<<<<
      SSSSSSSSSSS
      SSSSSSSSSSS
      >>>>>>>>>>>
      SSSSSSSSSSS
    `,
  }),
]

// --- Drivers ----------------------------------------------------------------

export const INITIAL_DRIVERS: Driver[] = [
  {
    id: "drv-001",
    name: "Selin Yılmaz",
    email: "selin.yilmaz@sehirposta.com.tr",
    phone: "+90 532 0142",
    plate: "34-AB-204",
    vehicle: "Tesla Model 3",
    joinedAt: "2024-09-12",
    tier: "plus",
    status: "active",
    initials: "SY",
  },
  {
    id: "drv-002",
    name: "Marcus Vella",
    email: "m.vella@vellaco.com.tr",
    phone: "+90 533 0918",
    plate: "06-TZ-918",
    vehicle: "Ford F-150",
    joinedAt: "2023-04-03",
    tier: "fleet",
    status: "active",
    initials: "MV",
  },
  {
    id: "drv-003",
    name: "Ayşe Kaya",
    email: "ayse@kayastudio.com.tr",
    phone: "+90 535 0552",
    plate: "35-RP-552",
    vehicle: "Volkswagen ID.4",
    joinedAt: "2025-01-20",
    tier: "standard",
    status: "active",
    initials: "AK",
  },
  {
    id: "drv-004",
    name: "Owen Reyes",
    email: "owen.reyes@sehirposta.com.tr",
    phone: "+90 542 0100",
    plate: "16-JN-100",
    vehicle: "Honda Civic",
    joinedAt: "2024-11-02",
    tier: "standard",
    status: "active",
    initials: "OR",
  },
  {
    id: "drv-005",
    name: "Pelin Aydın",
    email: "pelin@aydinlaw.com.tr",
    phone: "+90 532 0770",
    plate: "07-WS-770",
    vehicle: "BMW i4",
    joinedAt: "2024-02-17",
    tier: "plus",
    status: "active",
    initials: "PA",
  },
  {
    id: "drv-006",
    name: "Sofia Lindgren",
    email: "sofia.l@kuzeytasarim.com.tr",
    phone: "+90 544 0421",
    plate: "41-KE-421",
    vehicle: "Volvo XC40",
    joinedAt: "2025-03-08",
    tier: "standard",
    status: "active",
    initials: "SL",
  },
  {
    id: "drv-007",
    name: "Deniz Mert",
    email: "deniz@mertwellness.com.tr",
    phone: "+90 533 0633",
    plate: "34-DG-633",
    vehicle: "Toyota Prius",
    joinedAt: "2022-12-11",
    tier: "fleet",
    status: "suspended",
    initials: "DM",
  },
  {
    id: "drv-008",
    name: "Hana Okafor",
    email: "hana.okafor@hkx.dev.tr",
    phone: "+90 532 0285",
    plate: "06-HK-285",
    vehicle: "Hyundai Ioniq 5",
    joinedAt: "2025-04-19",
    tier: "plus",
    status: "active",
    initials: "HO",
  },
]

// --- Helpers to resolve seed reservation spot ids ---------------------------

function firstSpotIn(zoneId: string, offset = 0): string {
  const zone = ZONES.find((z) => z.id === zoneId)
  if (!zone) return ""
  let skipped = 0
  for (const row of zone.cells) {
    for (const cell of row) {
      if (cell.kind === "spot") {
        if (skipped === offset) return cell.spot.id
        skipped++
      }
    }
  }
  return ""
}

// --- Initial reservation history --------------------------------------------

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: "res-1042",
    spotId: firstSpotIn("downtown", 3),
    zoneId: "downtown",
    driverId: "drv-001",
    plate: "34-AB-204",
    driverName: "Selin Yılmaz",
    startTime: "2026-05-12T08:30:00",
    endTime: "2026-05-12T11:00:00",
    status: "active",
    amount: 112.5,
    paymentMethod: "card",
  },
  {
    id: "res-1041",
    spotId: firstSpotIn("riverside", 5),
    zoneId: "riverside",
    driverId: "drv-002",
    plate: "06-TZ-918",
    driverName: "Marcus Vella",
    startTime: "2026-05-12T07:15:00",
    endTime: "2026-05-12T09:45:00",
    status: "active",
    amount: 75.0,
    paymentMethod: "wallet",
  },
  {
    id: "res-1040",
    spotId: firstSpotIn("marina", 2),
    zoneId: "marina",
    driverId: "drv-003",
    plate: "35-RP-552",
    driverName: "Ayşe Kaya",
    startTime: "2026-05-11T18:00:00",
    endTime: "2026-05-11T22:30:00",
    status: "completed",
    amount: 247.5,
    paymentMethod: "card",
  },
  {
    id: "res-1039",
    spotId: firstSpotIn("civic", 1),
    zoneId: "civic",
    driverId: "drv-004",
    plate: "16-JN-100",
    driverName: "Owen Reyes",
    startTime: "2026-05-11T14:00:00",
    endTime: "2026-05-11T15:00:00",
    status: "completed",
    amount: 25.0,
    paymentMethod: "cash",
  },
  {
    id: "res-1038",
    spotId: firstSpotIn("downtown", 7),
    zoneId: "downtown",
    driverId: "drv-005",
    plate: "07-WS-770",
    driverName: "Pelin Aydın",
    startTime: "2026-05-11T09:00:00",
    endTime: "2026-05-11T12:00:00",
    status: "cancelled",
    amount: 0,
    paymentMethod: "card",
  },
  {
    id: "res-1037",
    spotId: firstSpotIn("riverside", 9),
    zoneId: "riverside",
    driverId: "drv-008",
    plate: "06-HK-285",
    driverName: "Hana Okafor",
    startTime: "2026-05-10T12:30:00",
    endTime: "2026-05-10T16:45:00",
    status: "completed",
    amount: 127.5,
    paymentMethod: "card",
  },
  {
    id: "res-1036",
    spotId: firstSpotIn("marina", 6),
    zoneId: "marina",
    driverId: "drv-006",
    plate: "41-KE-421",
    driverName: "Sofia Lindgren",
    startTime: "2026-05-10T10:00:00",
    endTime: "2026-05-10T13:30:00",
    status: "completed",
    amount: 192.5,
    paymentMethod: "wallet",
  },
  {
    id: "res-1035",
    spotId: firstSpotIn("civic", 4),
    zoneId: "civic",
    driverId: "drv-004",
    plate: "16-JN-100",
    driverName: "Owen Reyes",
    startTime: "2026-05-09T08:45:00",
    endTime: "2026-05-09T10:15:00",
    status: "completed",
    amount: 37.5,
    paymentMethod: "card",
  },
  {
    id: "res-1034",
    spotId: firstSpotIn("downtown", 12),
    zoneId: "downtown",
    driverId: "drv-002",
    plate: "06-TZ-918",
    driverName: "Marcus Vella",
    startTime: "2026-05-08T13:00:00",
    endTime: "2026-05-08T17:30:00",
    status: "completed",
    amount: 202.5,
    paymentMethod: "wallet",
  },
  {
    id: "res-1033",
    spotId: firstSpotIn("riverside", 14),
    zoneId: "riverside",
    driverId: "drv-001",
    plate: "34-AB-204",
    driverName: "Selin Yılmaz",
    startTime: "2026-05-07T19:00:00",
    endTime: "2026-05-07T22:00:00",
    status: "completed",
    amount: 90.0,
    paymentMethod: "card",
  },
]

// --- UI tokens ---------------------------------------------------------------

export const SPOT_TYPE_LABEL: Record<SpotType, string> = {
  standard: "Standard",
  compact: "Compact",
  ev: "EV Charging",
  accessible: "Accessible",
}

export const STATUS_LABEL: Record<SpotStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  occupied: "Occupied",
  "out-of-service": "Out of service",
}

export const TIER_LABEL: Record<DriverTier, string> = {
  standard: "Standard",
  plus: "Plus",
  fleet: "Fleet",
}
