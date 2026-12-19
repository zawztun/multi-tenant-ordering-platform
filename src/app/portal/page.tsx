"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Palette,
  PlusCircle,
  Receipt,
  Save,
  ShieldCheck,
  Store as StoreIcon,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformProvider";
import {
  formatCents,
  getContrastRatio,
  pickReadableForeground,
} from "@/lib/theme";
import { FontPreset, Order, RadiusPreset, ThemeConfig } from "@/lib/types";

const THEME_PRESETS: { name: string; patch: Partial<ThemeConfig> }[] = [
  {
    name: "Tokyo Crimson",
    patch: {
      primaryColor: "#C81E2B",
      primaryFg: "#FFFFFF",
      accentColor: "#F59E0B",
      accentFg: "#111827",
      backgroundColor: "#FAF8F5",
    },
  },
  {
    name: "McD Classic Gold",
    patch: {
      primaryColor: "#DA291C",
      primaryFg: "#FFFFFF",
      accentColor: "#FFC72C",
      accentFg: "#111827",
      backgroundColor: "#FFFDF7",
    },
  },
  {
    name: "Matcha Emerald",
    patch: {
      primaryColor: "#0F5132",
      primaryFg: "#FFFFFF",
      accentColor: "#D97706",
      accentFg: "#FFFFFF",
      backgroundColor: "#F6FAF7",
    },
  },
  {
    name: "Midnight Cobalt",
    patch: {
      primaryColor: "#1D4ED8",
      primaryFg: "#FFFFFF",
      accentColor: "#38BDF8",
      accentFg: "#0F172A",
      backgroundColor: "#F8FAFC",
    },
  },
];

export default function ContractorPortalPage() {
  const { activeTenant, categories, menuItems, stores, refreshPlatform } =
    usePlatform();

  const [draftTheme, setDraftTheme] = useState<ThemeConfig | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [tagline, setTagline] = useState("");
  const [savingTheme, setSavingTheme] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [newItemName, setNewItemName] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemPriceDollars, setNewItemPriceDollars] = useState("12.95");
  const [newItemCategoryId, setNewItemCategoryId] = useState("");
  const [creatingItem, setCreatingItem] = useState(false);

  useEffect(() => {
    if (!activeTenant) return;
    setDraftTheme(activeTenant.themeConfig);
    setBusinessName(activeTenant.businessName);
    setTagline(activeTenant.tagline);
  }, [activeTenant]);

  useEffect(() => {
    if (categories.length > 0 && !newItemCategoryId) {
      setNewItemCategoryId(categories[0].categoryId);
    }
  }, [categories, newItemCategoryId]);

  useEffect(() => {
    if (!activeTenant) return;
    let cancelled = false;
    async function loadOrders() {
      const res = await fetch(
        `/api/v1/orders?tenantId=${encodeURIComponent(activeTenant!.tenantId)}`
      );
      if (!cancelled && res.ok) {
        const data = await res.json();
        setOrders(data.orders ?? []);
      }
    }
    void loadOrders();
    return () => {
      cancelled = true;
    };
  }, [activeTenant]);

  if (!activeTenant || !draftTheme) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-theme bg-black/5" />
      </div>
    );
  }

  const tenantQuery = `?tenant=${encodeURIComponent(activeTenant.tenantId)}`;
  const primaryContrast = getContrastRatio(
    draftTheme.primaryColor,
    draftTheme.primaryFg
  );
  const bodyContrast = getContrastRatio(
    draftTheme.backgroundColor,
    draftTheme.textColor
  );
  const passesAa = primaryContrast >= 4.5 && bodyContrast >= 4.5;

  const handleColorChange = (field: "primaryColor" | "accentColor" | "backgroundColor", value: string) => {
    setDraftTheme((prev) => {
      if (!prev) return prev;
      if (field === "primaryColor") {
        return {
          ...prev,
          primaryColor: value,
          primaryFg: pickReadableForeground(value),
        };
      }
      if (field === "accentColor") {
        return {
          ...prev,
          accentColor: value,
          accentFg: pickReadableForeground(value),
        };
      }
      return {
        ...prev,
        backgroundColor: value,
      };
    });
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTheme(true);
    setSaveNotice(null);
    try {
      const res = await fetch("/api/v1/tenant/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.tenantId,
          businessName,
          tagline,
          themeConfig: draftTheme,
        }),
      });
      if (res.ok) {
        await refreshPlatform();
        setSaveNotice("Theme & branding saved and applied live across the storefront.");
      }
    } finally {
      setSavingTheme(false);
    }
  };

  const handleToggleStore = async (storeId: string, isActive: boolean) => {
    await fetch("/api/v1/stores/nearby", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: activeTenant.tenantId,
        storeId,
        isActive: !isActive,
      }),
    });
    await refreshPlatform();
  };

  const handleToggleItem = async (itemId: string, isAvailable: boolean) => {
    await fetch("/api/v1/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: activeTenant.tenantId,
        itemId,
        isAvailable: !isAvailable,
      }),
    });
    await refreshPlatform();
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !newItemCategoryId) return;
    setCreatingItem(true);
    try {
      const cents = Math.round(parseFloat(newItemPriceDollars || "10") * 100);
      const res = await fetch("/api/v1/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.tenantId,
          categoryId: newItemCategoryId,
          name: newItemName,
          description: newItemDesc || "Chef-crafted contractor special.",
          basePriceCents: Number.isNaN(cents) ? 1095 : cents,
          calories: 480,
          badge: "New",
          isFeatured: true,
        }),
      });
      if (res.ok) {
        setNewItemName("");
        setNewItemDesc("");
        await refreshPlatform();
      }
    } finally {
      setCreatingItem(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={`/${tenantQuery}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customer Storefront
          </Link>
          <h1 className="mt-1 font-heading text-3xl font-black text-ink">
            Contractor Portal — {activeTenant.businessName}
          </h1>
          <p className="text-sm text-muted">
            Customize your dynamic theme tokens, manage branch availability, menu items, and view tenant-isolated orders.
          </p>
        </div>

        <div className="rounded-btn border border-black/10 bg-surface px-4 py-2.5 text-xs">
          <div className="text-muted">Tenant Domain</div>
          <div className="font-mono font-bold text-ink">{activeTenant.domain}</div>
        </div>
      </div>

      {/* Theme Customizer + WCAG Contrast Checker */}
      <section className="rounded-theme border border-black/10 bg-surface p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-xl font-extrabold text-ink">
              Dynamic Theme Engine
            </h2>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              passesAa
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {passesAa ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            WCAG 2.1 AA Contrast: {primaryContrast}:1 (Primary) · {bodyContrast}:1 (Body)
          </div>
        </div>

        <form onSubmit={handleSaveTheme} className="mt-5 space-y-6">
          {/* Quick Presets */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-muted">
              One-Click Theme Presets
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    setDraftTheme((prev) =>
                      prev ? { ...prev, ...preset.patch } : prev
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-btn border border-black/15 bg-canvas px-3 py-2 text-xs font-bold text-ink hover:border-primary"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.patch.primaryColor }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Business Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Logo Emoji / Mark
              </label>
              <input
                type="text"
                value={draftTheme.logoEmoji}
                onChange={(e) =>
                  setDraftTheme({ ...draftTheme, logoEmoji: e.target.value })
                }
                className="w-full rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={draftTheme.heroTitle}
                onChange={(e) =>
                  setDraftTheme({ ...draftTheme, heroTitle: e.target.value })
                }
                className="w-full rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draftTheme.primaryColor}
                  onChange={(e) => handleColorChange("primaryColor", e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded border border-black/15"
                />
                <code className="text-xs font-mono text-muted">
                  {draftTheme.primaryColor}
                </code>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Accent / Badge Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draftTheme.accentColor}
                  onChange={(e) => handleColorChange("accentColor", e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded border border-black/15"
                />
                <code className="text-xs font-mono text-muted">
                  {draftTheme.accentColor}
                </code>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Canvas Background
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draftTheme.backgroundColor}
                  onChange={(e) =>
                    handleColorChange("backgroundColor", e.target.value)
                  }
                  className="h-10 w-12 cursor-pointer rounded border border-black/15"
                />
                <code className="text-xs font-mono text-muted">
                  {draftTheme.backgroundColor}
                </code>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Typography Preset
              </label>
              <select
                value={draftTheme.fontPreset}
                onChange={(e) =>
                  setDraftTheme({
                    ...draftTheme,
                    fontPreset: e.target.value as FontPreset,
                  })
                }
                className="w-full rounded-btn border border-black/15 bg-canvas/60 px-3 py-2.5 text-sm text-ink"
              >
                <option value="display">QSR Bold Display</option>
                <option value="sans">Modern Geometric Sans</option>
                <option value="serif">Editorial Serif</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink mb-1">
                Corner Radius
              </label>
              <select
                value={draftTheme.borderRadius}
                onChange={(e) =>
                  setDraftTheme({
                    ...draftTheme,
                    borderRadius: e.target.value as RadiusPreset,
                  })
                }
                className="w-full rounded-btn border border-black/15 bg-canvas/60 px-3 py-2.5 text-sm text-ink"
              >
                <option value="sharp">Sharp (6px)</option>
                <option value="rounded">Rounded (16px)</option>
                <option value="pill">Pill (24px / Full)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {saveNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {saveNotice}
              </span>
            ) : (
              <span className="text-xs text-muted">
                Changes inject directly into CSS variables (<code>--color-primary</code>,{" "}
                <code>--radius-card</code>, etc.).
              </span>
            )}

            <button
              type="submit"
              disabled={savingTheme}
              className="inline-flex items-center gap-2 rounded-btn px-5 py-2.5 text-sm font-extrabold shadow-sm transition hover:opacity-95"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-primary-fg)",
              }}
            >
              <Save className="h-4 w-4" />
              {savingTheme ? "Saving..." : "Save & Apply Theme"}
            </button>
          </div>
        </form>
      </section>

      {/* Store Branches & Menu Catalog Management */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Stores */}
        <section className="rounded-theme border border-black/10 bg-surface p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <StoreIcon className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Store Branches ({stores.length})
            </h2>
          </div>

          <div className="divide-y divide-black/10">
            {stores.map((store) => (
              <div
                key={store.storeId}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <div className="text-sm font-bold text-ink">{store.name}</div>
                  <div className="text-xs text-muted">
                    {store.address}, {store.city} · {store.estimatedPrepMins}m prep
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleStore(store.storeId, store.isActive)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    store.isActive
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "bg-black/10 text-muted hover:bg-black/15"
                  }`}
                >
                  {store.isActive ? "Active" : "Paused"}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Add Menu Item & Toggle Availability */}
        <section className="rounded-theme border border-black/10 bg-surface p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Quick Add Menu Item
            </h2>
          </div>

          <form onSubmit={handleCreateItem} className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Item name (e.g., Rainbow Roll)"
              className="rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                min="1"
                value={newItemPriceDollars}
                onChange={(e) => setNewItemPriceDollars(e.target.value)}
                className="w-24 rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
              />
              <select
                value={newItemCategoryId}
                onChange={(e) => setNewItemCategoryId(e.target.value)}
                className="flex-1 rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
              >
                {categories.map((cat) => (
                  <option key={cat.categoryId} value={cat.categoryId}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={newItemDesc}
              onChange={(e) => setNewItemDesc(e.target.value)}
              placeholder="Short item description..."
              className="sm:col-span-2 rounded-btn border border-black/15 bg-canvas/60 px-3 py-2 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={creatingItem}
              className="sm:col-span-2 rounded-btn py-2.5 text-xs font-extrabold"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-primary-fg)",
              }}
            >
              {creatingItem ? "Adding Item..." : "Publish to Menu"}
            </button>
          </form>

          <div className="border-t border-black/10 pt-3">
            <div className="text-xs font-bold uppercase tracking-wide text-muted mb-2">
              Active Catalog ({menuItems.length} items)
            </div>
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {menuItems.map((item) => (
                <div
                  key={item.itemId}
                  className="flex items-center justify-between rounded-btn bg-canvas/60 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-ink">
                    {item.name} · {formatCents(item.basePriceCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleItem(item.itemId, item.isAvailable)}
                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                      item.isAvailable
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {item.isAvailable ? "In Stock" : "86'd"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Tenant-Isolated Recent Orders */}
      <section className="rounded-theme border border-black/10 bg-surface p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-primary" />
          <h2 className="font-heading text-lg font-extrabold text-ink">
            Recent Store Orders ({orders.length})
          </h2>
        </div>

        {orders.length === 0 ? (
          <p className="text-sm text-muted">
            No orders placed for <strong>{activeTenant.businessName}</strong> yet. Add an item from the storefront and complete checkout to see live tenant-isolated orders appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/10 text-muted uppercase">
                  <th className="py-2 pr-4">Order</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Branch</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Items</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {orders.map((ord) => (
                  <tr key={ord.orderId}>
                    <td className="py-3 pr-4 font-bold text-ink">
                      {ord.orderNumber}
                    </td>
                    <td className="py-3 pr-4">{ord.customerName}</td>
                    <td className="py-3 pr-4 text-muted">{ord.storeName}</td>
                    <td className="py-3 pr-4 capitalize">{ord.fulfillmentType}</td>
                    <td className="py-3 pr-4">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </td>
                    <td className="py-3 text-right font-extrabold text-ink">
                      {formatCents(ord.totalAmountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
