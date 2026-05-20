"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, MapPin, ParkingSquare, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/lib/auth-store"

const NAV = [
  { href: "/", label: "Plan" },
  { href: "/reservations", label: "Reservations" },
  { href: "/drivers", label: "Drivers" },
  { href: "/reports", label: "Reports" },
]

export function DashboardHeader() {
  const pathname = usePathname()
  const user = useAuthStore((state) => state.user)
  const role = useAuthStore((state) => state.role)
  const logout = useAuthStore((state) => state.logout)

  const name = user?.full_name || "Aymen Slimani"
  const initials = name
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ParkingSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="font-semibold text-foreground">CityParking</p>
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Operations</p>
          </div>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href) ?? false
            return (
              <Button
                key={item.href}
                asChild
                variant="ghost"
                size="sm"
                className={cn(
                  "relative",
                  active
                    ? "bg-primary/10 text-foreground hover:bg-primary/15"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Link href={item.href}>
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </Button>
            )
          })}
        </nav>

        <div className="relative ml-auto hidden flex-1 max-w-xs md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search spot, plate, driver…"
            className="h-9 border-border/60 bg-background/60 pl-9 text-sm"
          />
        </div>

        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
        </Button>

        {!user ? (
          <Button asChild size="sm" variant="outline" className="border-primary text-primary hover:bg-primary/10">
            <Link href="/login">Sign In</Link>
          </Button>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-card/60 px-2.5 py-1.5">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-primary/15 text-xs font-medium text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden text-left leading-tight sm:block">
              <p className="text-xs font-medium text-foreground">{name}</p>
              <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <MapPin className="h-2.5 w-2.5" />
                {role ? role.charAt(0).toUpperCase() + role.slice(1) : "Operator"}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={logout} className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground">
              Logout
            </Button>
          </div>
        )}
      </div>

      {/* Mobile nav */}
      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-border/60 px-4 py-2 md:hidden"
        aria-label="Primary mobile"
      >
        {NAV.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href) ?? false
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-md px-3 py-1.5 text-xs font-medium",
                active
                  ? "bg-primary/15 text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
