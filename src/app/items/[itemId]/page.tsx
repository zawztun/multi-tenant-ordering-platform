"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Flame,
  Info,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { FoodArtwork } from "@/components/FoodArtwork";
import { usePlatform } from "@/components/PlatformProvider";
import { formatCents } from "@/lib/theme";
import { CartSelection, MenuItem } from "@/lib/types";

export default function ItemDetailPage() {
  const params = useParams<{ itemId: string }>();
  const itemId = params?.itemId ?? "";

  const {
    activeTenant,
    menuItems,
    selectedStore,
    addToCart,
    setIsStoreModalOpen,
  } = usePlatform();

  const [fetchedItem, setFetchedItem] = useState<MenuItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const tenantId = activeTenant?.tenantId ?? "sakura-roll";
  const tenantQuery = `?tenant=${encodeURIComponent(tenantId)}`;

  // Fetch item directly from API (ensures deep links work cleanly)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const fromContext = menuItems.find(
        (m) => m.itemId === itemId && m.tenantId === tenantId
      );
      if (fromContext) {
        setFetchedItem(fromContext);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/v1/menu/items/${encodeURIComponent(itemId)}?tenantId=${encodeURIComponent(tenantId)}`
        );
        if (!cancelled && res.ok) {
          const data = await res.json();
          setFetchedItem(data.item ?? null);
        } else if (!cancelled) {
          setFetchedItem(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (itemId) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [itemId, menuItems, tenantId]);

  // Initialize default modifier selections when item loads
  useEffect(() => {
    if (!fetchedItem) return;
    const defaults: Record<string, string[]> = {};
    fetchedItem.modifierGroups.forEach((group) => {
      const preselected = group.options
        .filter((o) => o.isDefault)
        .map((o) => o.optionId);
      if (preselected.length > 0) {
        defaults[group.groupId] = preselected.slice(0, group.maxSelect);
      } else if (group.minSelect > 0 && group.options.length > 0) {
        defaults[group.groupId] = [group.options[0].optionId];
      } else {
        defaults[group.groupId] = [];
      }
    });
    setSelectedByGroup(defaults);
    setQuantity(1);
    setValidationError(null);
  }, [fetchedItem]);

  const toggleOption = (
    groupId: string,
    optionId: string,
    minSelect: number,
    maxSelect: number
  ) => {
    setValidationError(null);
    setSelectedByGroup((prev) => {
      const current = prev[groupId] ?? [];
      if (maxSelect === 1) {
        if (current.includes(optionId) && minSelect === 0) {
          return { ...prev, [groupId]: [] };
        }
        return { ...prev, [groupId]: [optionId] };
      }

      if (current.includes(optionId)) {
        if (current.length <= minSelect) return prev;
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }

      if (current.length >= maxSelect) {
        return { ...prev, [groupId]: [...current.slice(1), optionId] };
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const { unitTotalCents, totalCalories, selections } = useMemo(() => {
    if (!fetchedItem) {
      return { unitTotalCents: 0, totalCalories: 0, selections: [] as CartSelection[] };
    }
    let deltaCents = 0;
    let deltaCals = 0;
    const builtSelections: CartSelection[] = [];

    fetchedItem.modifierGroups.forEach((group) => {
      const chosenIds = selectedByGroup[group.groupId] ?? [];
      if (chosenIds.length === 0) return;

      const chosenOptions = group.options.filter((o) =>
        chosenIds.includes(o.optionId)
      );
      const groupDelta = chosenOptions.reduce((sum, o) => sum + o.priceDeltaCents, 0);
      const groupCals = chosenOptions.reduce(
        (sum, o) => sum + (o.caloriesDelta ?? 0),
        0
      );
      deltaCents += groupDelta;
      deltaCals += groupCals;

      builtSelections.push({
        groupId: group.groupId,
        groupName: group.name,
        optionIds: chosenOptions.map((o) => o.optionId),
        optionNames: chosenOptions.map((o) => o.name),
        priceDeltaCents: groupDelta,
      });
    });

    return {
      unitTotalCents: fetchedItem.basePriceCents + deltaCents,
      totalCalories: Math.max(0, fetchedItem.calories + deltaCals),
      selections: builtSelections,
    };
  }, [fetchedItem, selectedByGroup]);

  const handleAddToOrder = () => {
    if (!fetchedItem) return;

    for (const group of fetchedItem.modifierGroups) {
      const chosen = selectedByGroup[group.groupId] ?? [];
      if (chosen.length < group.minSelect) {
        setValidationError(`Please choose an option for "${group.name}".`);
        return;
      }
    }

    addToCart({
      cartItemId: `${fetchedItem.itemId}_${Date.now().toString(36)}`,
      tenantId,
      itemId: fetchedItem.itemId,
      name: fetchedItem.name,
      imageKey: fetchedItem.imageKey,
      basePriceCents: fetchedItem.basePriceCents,
      quantity,
      selections,
      unitTotalCents,
      specialInstructions: specialInstructions.trim() || undefined,
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-96 animate-pulse rounded-theme bg-black/5" />
      </div>
    );
  }

  if (!fetchedItem) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-extrabold text-ink">
          Menu item not found
        </h1>
        <p className="mt-2 text-sm text-muted">
          This item is not part of the active contractor&apos;s catalog.
        </p>
        <Link
          href={`/${tenantQuery}`}
          className="mt-6 inline-flex items-center gap-2 rounded-btn px-5 py-3 text-sm font-bold"
          style={{
            backgroundColor: "var(--color-primary)",
            color: "var(--color-primary-fg)",
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* Back Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href={`/${tenantQuery}`}
            className="inline-flex items-center gap-2 rounded-btn px-3 py-1.5 text-sm font-bold text-ink hover:bg-black/5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {activeTenant?.businessName ?? "Menu"}
          </Link>

          <button
            type="button"
            onClick={() => setIsStoreModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-primary"
          >
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {selectedStore ? selectedStore.name : "Select Store"}
          </button>
        </div>

        {/* Hero Split */}
        <div className="grid gap-8 rounded-theme border border-black/10 bg-surface p-6 shadow-sm md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="relative overflow-hidden rounded-theme">
              <FoodArtwork
                imageKey={fetchedItem.imageKey}
                name={fetchedItem.name}
                className="h-72 md:h-80 w-full"
              />
              {fetchedItem.badge && (
                <span
                  className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold uppercase"
                  style={{
                    backgroundColor: "var(--color-accent)",
                    color: "var(--color-accent-fg)",
                  }}
                >
                  <Flame className="h-3.5 w-3.5" />
                  {fetchedItem.badge}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between md:col-span-7 space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-heading text-3xl font-black text-ink">
                  {fetchedItem.name}
                </h1>
                <span className="shrink-0 font-heading text-2xl font-black text-primary">
                  {formatCents(fetchedItem.basePriceCents)}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-muted">
                {fetchedItem.description}
              </p>

              {/* Nutrition & Allergens */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-bold text-ink border border-black/10">
                  <Info className="h-3.5 w-3.5 text-primary" />
                  {totalCalories} Calories
                </span>
                {fetchedItem.allergens.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Contains: {fetchedItem.allergens.join(", ")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Allergen-Friendly
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-btn bg-canvas/80 p-3.5 text-xs text-muted border border-black/10">
              Customize your choices below. Prices update automatically before adding to your order.
            </div>
          </div>
        </div>

        {/* Dynamic Modifier Groups */}
        <div className="space-y-5">
          {fetchedItem.modifierGroups.map((group) => {
            const chosen = selectedByGroup[group.groupId] ?? [];
            const isRequired = group.minSelect > 0;

            return (
              <section
                key={group.groupId}
                className="rounded-theme border border-black/10 bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/10">
                  <div>
                    <h2 className="font-heading text-lg font-extrabold text-ink">
                      {group.name}
                    </h2>
                    <p className="text-xs text-muted">
                      {group.maxSelect === 1
                        ? "Select 1 option"
                        : `Select up to ${group.maxSelect} options`}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                      isRequired
                        ? "bg-primary/10 text-primary"
                        : "bg-black/5 text-muted"
                    }`}
                  >
                    {isRequired ? "Required" : "Optional"}
                  </span>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {group.options.map((option) => {
                    const isSelected = chosen.includes(option.optionId);
                    return (
                      <button
                        key={option.optionId}
                        type="button"
                        onClick={() =>
                          toggleOption(
                            group.groupId,
                            option.optionId,
                            group.minSelect,
                            group.maxSelect
                          )
                        }
                        className={`flex items-center justify-between rounded-btn border p-3.5 text-left transition ${
                          isSelected
                            ? "border-primary bg-primary/[0.06] ring-1 ring-primary"
                            : "border-black/10 bg-canvas/40 hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? "border-primary bg-primary text-primary-fg"
                                : "border-black/25 bg-surface"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-ink">
                              {option.name}
                            </div>
                            {option.caloriesDelta !== undefined && option.caloriesDelta !== 0 && (
                              <div className="text-[11px] text-muted">
                                {option.caloriesDelta > 0
                                  ? `+${option.caloriesDelta} Cal`
                                  : `${option.caloriesDelta} Cal`}
                              </div>
                            )}
                          </div>
                        </div>

                        <span className="text-xs font-extrabold text-ink">
                          {option.priceDeltaCents > 0
                            ? `+${formatCents(option.priceDeltaCents)}`
                            : "Included"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Special Kitchen Instructions */}
          <section className="rounded-theme border border-black/10 bg-surface p-5 shadow-sm">
            <label
              htmlFor="special-instructions"
              className="block font-heading text-base font-extrabold text-ink"
            >
              Special Instructions (Optional)
            </label>
            <textarea
              id="special-instructions"
              rows={2}
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g., Sauce on the side, extra napkins, no sesame..."
              className="mt-2 w-full rounded-btn border border-black/15 bg-canvas/50 p-3 text-sm text-ink outline-none focus:border-primary"
            />
          </section>

          {validationError && (
            <div className="rounded-btn bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {validationError}
            </div>
          )}
        </div>
      </div>

      {/* Sticky "Add to Order" Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-black/10 bg-surface/95 backdrop-blur-md shadow-[0_-8px_24px_rgba(0,0,0,0.06)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="inline-flex items-center rounded-btn border border-black/15 bg-canvas">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-3.5 py-2.5 text-ink hover:bg-black/5"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="px-4 text-sm font-extrabold text-ink">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(25, q + 1))}
              className="px-3.5 py-2.5 text-ink hover:bg-black/5"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToOrder}
            className="flex flex-1 sm:flex-initial sm:min-w-[280px] items-center justify-center gap-2.5 rounded-btn px-6 py-3.5 text-sm font-extrabold shadow-md transition hover:opacity-95 active:scale-[0.99]"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-primary-fg)",
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Add to Order · {formatCents(unitTotalCents * quantity)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
