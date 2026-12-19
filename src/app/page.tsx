"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  Navigation,
  Search,
  Sparkles,
} from "lucide-react";
import { FoodArtwork } from "@/components/FoodArtwork";
import { usePlatform } from "@/components/PlatformProvider";
import { formatCents } from "@/lib/theme";

export default function HomePage() {
  const {
    activeTenant,
    categories,
    menuItems,
    selectedStore,
    userLocation,
    isLoading,
    setIsStoreModalOpen,
  } = usePlatform();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const tenantQuery = activeTenant
    ? `?tenant=${encodeURIComponent(activeTenant.tenantId)}`
    : "";

  const featuredItems = useMemo(
    () => menuItems.filter((item) => item.isFeatured && item.isAvailable),
    [menuItems]
  );

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (!item.isAvailable) return false;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (selectedCategoryId === "all") return true;
      const selectedCat = categories.find((c) => c.categoryId === selectedCategoryId);
      if (selectedCat?.slug === "featured") {
        return item.isFeatured;
      }
      return item.categoryId === selectedCategoryId;
    });
  }, [categories, menuItems, searchQuery, selectedCategoryId]);

  if (isLoading && !activeTenant) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-theme bg-black/5" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-theme bg-black/5" />
          ))}
        </div>
      </div>
    );
  }

  const theme = activeTenant?.themeConfig;
  const heroItem = featuredItems[0] ?? menuItems[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-8">
      {/* Location Strip */}
      <section className="flex flex-col gap-3 rounded-theme border border-black/10 bg-surface px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn"
            style={{
              backgroundColor: "var(--color-accent)",
              color: "var(--color-accent-fg)",
            }}
          >
            <MapPin className="h-5 w-5" />
          </span>
          <div>
            <div className="text-xs font-semibold text-muted">
              Nearest branch to <span className="text-ink">{userLocation.label}</span>
            </div>
            <div className="text-sm font-bold text-ink">
              {selectedStore ? (
                <>
                  {selectedStore.name}{" "}
                  <span className="font-normal text-muted">
                    · {selectedStore.distanceKm} km · ~{selectedStore.estimatedPrepMins} min prep
                  </span>
                </>
              ) : (
                "Select a nearby store to begin"
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsStoreModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-btn border border-black/15 bg-canvas px-4 py-2 text-xs font-bold text-ink transition hover:border-primary hover:text-primary"
        >
          <Navigation className="h-3.5 w-3.5 text-primary" />
          Change Store / Map
        </button>
      </section>

      {/* QSR Hero Banner (McDonald's-inspired split promo hero) */}
      <section
        className="relative overflow-hidden rounded-theme shadow-lg"
        style={{
          backgroundColor: "var(--color-primary)",
          color: "var(--color-primary-fg)",
        }}
      >
        <div className="grid items-center gap-6 p-6 md:grid-cols-12 md:p-10">
          <div className="md:col-span-7 space-y-4">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-accent-fg)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {theme?.heroBadge ?? "FEATURED"}
            </span>

            <h1 className="font-heading text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              {theme?.heroTitle ?? activeTenant?.businessName}
            </h1>

            <p className="max-w-xl text-sm sm:text-base opacity-90 leading-relaxed">
              {theme?.heroSubtitle ?? activeTenant?.tagline}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {heroItem && (
                <Link
                  href={`/items/${heroItem.itemId}${tenantQuery}`}
                  className="inline-flex items-center gap-2 rounded-btn px-6 py-3.5 text-sm font-extrabold shadow-md transition hover:scale-[1.02]"
                  style={{
                    backgroundColor: "var(--color-accent)",
                    color: "var(--color-accent-fg)",
                  }}
                >
                  {theme?.heroCta ?? "Order Now"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href={`/portal${tenantQuery}`}
                className="inline-flex items-center gap-2 rounded-btn border border-white/30 bg-white/10 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                Customize Client Theme
              </Link>
            </div>
          </div>

          <div className="md:col-span-5">
            {heroItem && (
              <Link
                href={`/items/${heroItem.itemId}${tenantQuery}`}
                className="group block overflow-hidden rounded-theme bg-surface/95 p-3 shadow-xl transition hover:-translate-y-1"
              >
                <FoodArtwork
                  imageKey={heroItem.imageKey}
                  name={heroItem.name}
                  className="h-48 sm:h-56 w-full rounded-btn"
                />
                <div className="mt-3 flex items-center justify-between px-1 text-ink">
                  <div>
                    <div className="font-heading text-base font-extrabold">
                      {heroItem.name}
                    </div>
                    <div className="text-xs text-muted">
                      {heroItem.calories} Cal · Tap to customize
                    </div>
                  </div>
                  <span className="rounded-btn bg-primary/10 px-3 py-1.5 text-sm font-extrabold text-primary">
                    {formatCents(heroItem.basePriceCents)}
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Horizontal Scrollable QSR Category Rail + Search */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-heading text-2xl font-extrabold text-ink">
            Explore Our Menu
          </h2>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rolls, combos, drinks..."
              className="w-full rounded-btn border border-black/15 bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("all")}
            className={`shrink-0 flex items-center gap-2 rounded-btn border px-4 py-2.5 text-sm font-bold transition ${
              selectedCategoryId === "all"
                ? "border-transparent shadow-sm"
                : "border-black/10 bg-surface text-ink hover:border-primary/40"
            }`}
            style={
              selectedCategoryId === "all"
                ? {
                    backgroundColor: "var(--color-primary)",
                    color: "var(--color-primary-fg)",
                  }
                : undefined
            }
          >
            <span>🍽️</span>
            <span>All Items</span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.categoryId;
            return (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => setSelectedCategoryId(cat.categoryId)}
                className={`shrink-0 flex items-center gap-2 rounded-btn border px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? "border-transparent shadow-sm"
                    : "border-black/10 bg-surface text-ink hover:border-primary/40"
                }`}
                style={
                  active
                    ? {
                        backgroundColor: "var(--color-primary)",
                        color: "var(--color-primary-fg)",
                      }
                    : undefined
                }
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top-Selling & Filtered Item Grid */}
      <section>
        {visibleItems.length === 0 ? (
          <div className="rounded-theme border border-dashed border-black/15 bg-surface p-10 text-center">
            <p className="font-heading text-lg font-bold text-ink">
              No matching menu items
            </p>
            <p className="mt-1 text-sm text-muted">
              Try clearing your search filter or picking another category.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((item) => (
              <Link
                key={item.itemId}
                href={`/items/${item.itemId}${tenantQuery}`}
                className="group flex flex-col overflow-hidden rounded-theme border border-black/10 bg-surface shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative">
                  <FoodArtwork
                    imageKey={item.imageKey}
                    name={item.name}
                    className="h-48 w-full"
                  />
                  {item.badge && (
                    <span
                      className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide shadow"
                      style={{
                        backgroundColor: "var(--color-accent)",
                        color: "var(--color-accent-fg)",
                      }}
                    >
                      <Flame className="h-3 w-3" />
                      {item.badge}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-heading text-lg font-extrabold text-ink group-hover:text-primary transition-colors">
                      {item.name}
                    </h3>
                    <span className="shrink-0 font-heading text-base font-black text-primary">
                      {formatCents(item.basePriceCents)}
                    </span>
                  </div>

                  <p className="mt-1.5 flex-1 text-xs text-muted leading-relaxed line-clamp-2">
                    {item.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-3">
                    <div className="flex items-center gap-3 text-xs text-muted">
                      <span>{item.calories} Cal</span>
                      {selectedStore && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {selectedStore.estimatedPrepMins}m
                        </span>
                      )}
                    </div>

                    <span
                      className="inline-flex items-center gap-1 rounded-btn px-3 py-1.5 text-xs font-extrabold transition"
                      style={{
                        backgroundColor: "var(--color-primary)",
                        color: "var(--color-primary-fg)",
                      }}
                    >
                      Customize
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
