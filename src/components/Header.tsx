"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, ShoppingBag, SlidersHorizontal, Store, ChevronDown } from "lucide-react";
import { usePlatform } from "./PlatformProvider";
import { formatCents } from "@/lib/theme";

export function Header() {
  const pathname = usePathname();
  const {
    tenants,
    activeTenant,
    selectedStore,
    fulfillmentType,
    cartCount,
    cartSubtotalCents,
    switchTenant,
    setIsCartOpen,
    setIsStoreModalOpen,
  } = usePlatform();

  const tenant = activeTenant;
  const tenantQuery = tenant ? `?tenant=${encodeURIComponent(tenant.tenantId)}` : "";

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-surface/95 backdrop-blur-md shadow-sm">
      {/* Multi-tenant contractor demo bar */}
      <div className="bg-ink text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded bg-white/15 px-2 py-0.5 font-semibold tracking-wide">
              MULTI-TENANT PLATFORM
            </span>
            <span className="hidden sm:inline text-white/75">
              Active Contractor: <strong className="text-white">{tenant?.businessName ?? "Loading..."}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="tenant-switcher" className="text-white/75">
              Switch Client:
            </label>
            <div className="relative">
              <select
                id="tenant-switcher"
                value={tenant?.tenantId ?? "sakura-roll"}
                onChange={(e) => void switchTenant(e.target.value)}
                className="appearance-none rounded-md bg-white/15 py-1 pl-2.5 pr-7 text-xs font-medium text-white outline-none hover:bg-white/25 focus:ring-2 focus:ring-white/40 cursor-pointer"
              >
                {tenants.map((t) => (
                  <option key={t.tenantId} value={t.tenantId} className="text-neutral-900">
                    {t.themeConfig.logoEmoji} {t.businessName}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/80" />
            </div>
          </div>
        </div>
      </div>

      {/* Main QSR Navigation Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link
            href={`/${tenantQuery}`}
            className="flex items-center gap-2.5 group"
          >
            <span
              className="flex h-11 w-11 items-center justify-center rounded-btn text-2xl shadow-sm transition-transform group-hover:scale-105"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-primary-fg)",
              }}
            >
              {tenant?.themeConfig.logoEmoji ?? "🍣"}
            </span>
            <div className="leading-tight">
              <div className="font-heading text-lg font-extrabold tracking-tight text-ink">
                {tenant?.businessName ?? "Sakura Roll Co."}
              </div>
              <div className="hidden md:block text-xs text-muted">
                Order Online · Fast Pickup & Delivery
              </div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold">
            <Link
              href={`/${tenantQuery}`}
              className={`rounded-btn px-3.5 py-2 transition-colors ${
                pathname === "/"
                  ? "bg-primary/10 text-primary"
                  : "text-ink/80 hover:bg-black/5"
              }`}
            >
              Menu
            </Link>
            <button
              type="button"
              onClick={() => setIsStoreModalOpen(true)}
              className="rounded-btn px-3.5 py-2 text-ink/80 hover:bg-black/5 transition-colors flex items-center gap-1.5"
            >
              <Store className="h-4 w-4" />
              Locations
            </button>
            <Link
              href={`/portal${tenantQuery}`}
              className={`rounded-btn px-3.5 py-2 transition-colors flex items-center gap-1.5 ${
                pathname?.startsWith("/portal")
                  ? "bg-primary/10 text-primary"
                  : "text-ink/80 hover:bg-black/5"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Contractor Portal
            </Link>
          </nav>
        </div>

        {/* Store Selector + Cart Button */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsStoreModalOpen(true)}
            className="flex items-center gap-2 rounded-btn border border-black/10 bg-canvas px-3 py-2 text-left transition hover:border-primary/40 hover:bg-primary/5"
          >
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <div className="hidden sm:block leading-tight">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                {fulfillmentType === "delivery" ? "Deliver from" : "Pickup at"}
              </div>
              <div className="max-w-[175px] truncate text-xs font-bold text-ink">
                {selectedStore ? selectedStore.name : "Choose nearby store"}
              </div>
            </div>
            <span className="text-xs font-bold text-primary underline-offset-2 hover:underline">
              {selectedStore ? "Change" : "Select Store"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 rounded-btn px-4 py-2.5 text-sm font-bold shadow-sm transition hover:opacity-95 active:scale-[0.98]"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-primary-fg)",
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">
              {cartCount > 0 ? formatCents(cartSubtotalCents) : "Order"}
            </span>
            <span
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-extrabold"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-accent-fg)",
              }}
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
