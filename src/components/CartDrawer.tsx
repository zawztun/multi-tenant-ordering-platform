"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  Store as StoreIcon,
  X,
} from "lucide-react";
import { formatCents } from "@/lib/theme";
import { FoodArtwork } from "./FoodArtwork";
import { usePlatform } from "./PlatformProvider";

export function CartDrawer() {
  const {
    activeTenant,
    selectedStore,
    fulfillmentType,
    cart,
    cartSubtotalCents,
    isCartOpen,
    lastOrder,
    setFulfillmentType,
    setIsCartOpen,
    setIsStoreModalOpen,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setLastOrder,
  } = usePlatform();

  const [customerName, setCustomerName] = useState("Alex Morgan");
  const [customerEmail, setCustomerEmail] = useState("alex@example.com");
  const [deliveryAddress, setDeliveryAddress] = useState("350 5th Ave, Apt 14B, New York, NY");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "apple_pay" | "google_pay">("card");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isCartOpen) return null;

  const canDeliver = selectedStore?.supportsDelivery ?? true;
  const effectiveFulfillment =
    fulfillmentType === "delivery" && canDeliver ? "delivery" : "pickup";

  const taxCents = Math.round(cartSubtotalCents * 0.08875);
  const deliveryFeeCents = effectiveFulfillment === "delivery" && cart.length > 0 ? 399 : 0;
  const totalCents = cartSubtotalCents + taxCents + deliveryFeeCents;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTenant || !selectedStore || cart.length === 0) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.tenantId,
          storeId: selectedStore.storeId,
          customerName,
          customerEmail,
          fulfillmentType: effectiveFulfillment,
          deliveryAddress:
            effectiveFulfillment === "delivery" ? deliveryAddress : undefined,
          items: cart.map((item) => {
            const selectedOptions: Record<string, string[]> = {};
            item.selections.forEach((sel) => {
              selectedOptions[sel.groupId] = sel.optionIds;
            });
            return {
              itemId: item.itemId,
              quantity: item.quantity,
              selectedOptions,
              specialInstructions: item.specialInstructions,
            };
          }),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to place order.");
        return;
      }

      setLastOrder(data.order);
      clearCart();
    } catch {
      setError("Network error while submitting your order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Your Order
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="rounded-full p-2 text-muted hover:bg-black/5 hover:text-ink"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Order Confirmation Receipt View */}
        {lastOrder && cart.length === 0 ? (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="rounded-theme border border-emerald-200 bg-emerald-50/70 p-5 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                Order Confirmed · {lastOrder.orderNumber}
              </p>
              <h3 className="mt-1 font-heading text-xl font-extrabold text-ink">
                Ready in ~{lastOrder.estimatedReadyMins} mins
              </h3>
              <p className="mt-1 text-xs text-muted">
                {lastOrder.fulfillmentType === "delivery"
                  ? `Delivering to ${lastOrder.deliveryAddress}`
                  : `Pickup at ${lastOrder.storeName}`}
              </p>

              {/* Status Bar */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-[11px] font-semibold">
                <div className="rounded-btn bg-emerald-600 py-1.5 text-white">
                  1. Confirmed
                </div>
                <div className="rounded-btn bg-white py-1.5 text-muted border border-black/10">
                  2. Preparing
                </div>
                <div className="rounded-btn bg-white py-1.5 text-muted border border-black/10">
                  3. {lastOrder.fulfillmentType === "delivery" ? "On the Way" : "Ready"}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-theme border border-black/10 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-muted">
                Receipt Summary
              </h4>
              <ul className="mt-3 space-y-2.5 text-sm">
                {lastOrder.items.map((line, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <div>
                      <div className="font-semibold text-ink">
                        {line.quantity}× {line.name}
                      </div>
                      {line.modifiersSummary.length > 0 && (
                        <div className="text-xs text-muted">
                          {line.modifiersSummary.join(", ")}
                        </div>
                      )}
                    </div>
                    <span className="font-semibold text-ink">
                      {formatCents(line.lineTotalCents)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-black/10 pt-3 space-y-1 text-xs text-muted">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCents(lastOrder.subtotalCents)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span>{formatCents(lastOrder.taxCents)}</span>
                </div>
                {lastOrder.deliveryFeeCents > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span>{formatCents(lastOrder.deliveryFeeCents)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 text-sm font-extrabold text-ink">
                  <span>Total Paid</span>
                  <span>{formatCents(lastOrder.totalAmountCents)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setLastOrder(null);
                setIsCartOpen(false);
              }}
              className="mt-5 w-full rounded-btn py-3 text-sm font-bold"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-primary-fg)",
              }}
            >
              Start Another Order
            </button>
          </div>
        ) : (
          <>
            {/* Fulfillment Toggle & Store Bar */}
            <div className="border-b border-black/10 bg-canvas/70 px-5 py-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-btn bg-black/5 p-1">
                <button
                  type="button"
                  onClick={() => setFulfillmentType("pickup")}
                  className={`flex items-center justify-center gap-1.5 rounded-btn py-2 text-xs font-bold transition ${
                    effectiveFulfillment === "pickup"
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <StoreIcon className="h-3.5 w-3.5" />
                  Pickup
                </button>
                <button
                  type="button"
                  disabled={!canDeliver}
                  onClick={() => setFulfillmentType("delivery")}
                  className={`flex items-center justify-center gap-1.5 rounded-btn py-2 text-xs font-bold transition disabled:opacity-45 ${
                    effectiveFulfillment === "delivery"
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" />
                  {canDeliver ? "Delivery" : "No Delivery"}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-ink">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span className="font-semibold truncate max-w-[230px]">
                    {selectedStore ? selectedStore.name : "No store selected"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStoreModalOpen(true)}
                  className="font-bold text-primary hover:underline"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Cart Items & Checkout Form */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <span className="text-5xl">
                    {activeTenant?.themeConfig.logoEmoji ?? "🍣"}
                  </span>
                  <h3 className="mt-3 font-heading text-lg font-bold text-ink">
                    Your bag is empty
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-muted">
                    Browse the menu and customize your favorite items to start an order.
                  </p>
                </div>
              ) : (
                <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
                  <ul className="space-y-3">
                    {cart.map((item) => (
                      <li
                        key={item.cartItemId}
                        className="flex gap-3 rounded-theme border border-black/10 p-3"
                      >
                        <FoodArtwork
                          imageKey={item.imageKey}
                          name={item.name}
                          className="h-16 w-16 shrink-0 rounded-btn"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-heading text-sm font-bold text-ink truncate">
                              {item.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.cartItemId)}
                              className="text-muted hover:text-red-600"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {item.selections.length > 0 && (
                            <p className="mt-0.5 text-[11px] text-muted leading-snug">
                              {item.selections
                                .flatMap((s) => s.optionNames)
                                .join(" · ")}
                            </p>
                          )}
                          {item.specialInstructions && (
                            <p className="mt-0.5 text-[11px] italic text-muted">
                              Note: {item.specialInstructions}
                            </p>
                          )}

                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-btn border border-black/15 bg-canvas">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.cartItemId, -1)}
                                className="px-2 py-1 text-ink hover:bg-black/5"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2.5 text-xs font-bold text-ink">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.cartItemId, 1)}
                                className="px-2 py-1 text-ink hover:bg-black/5"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="text-sm font-extrabold text-ink">
                              {formatCents(item.unitTotalCents * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Customer & Payment Details */}
                  <div className="rounded-theme border border-black/10 bg-canvas/50 p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                      Checkout Details
                    </h3>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full rounded-btn border border-black/15 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Receipt Email
                      </label>
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full rounded-btn border border-black/15 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                      />
                    </div>

                    {effectiveFulfillment === "delivery" && (
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Delivery Address
                        </label>
                        <input
                          type="text"
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          className="w-full rounded-btn border border-black/15 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1.5">
                        Payment Method
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: "card", label: "Card ••4242" },
                          { id: "apple_pay", label: "Apple Pay" },
                          { id: "google_pay", label: "Google Pay" },
                        ].map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() =>
                              setPaymentMethod(pm.id as "card" | "apple_pay" | "google_pay")
                            }
                            className={`flex items-center justify-center gap-1 rounded-btn border py-2 text-[11px] font-bold transition ${
                              paymentMethod === pm.id
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-black/15 bg-surface text-ink"
                            }`}
                          >
                            <CreditCard className="h-3 w-3" />
                            {pm.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-btn bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      {error}
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Footer Totals & Place Order CTA */}
            {cart.length > 0 && (
              <div className="border-t border-black/10 bg-surface px-5 py-4 space-y-3">
                <div className="space-y-1 text-xs text-muted">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCents(cartSubtotalCents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Tax (8.875%)</span>
                    <span>{formatCents(taxCents)}</span>
                  </div>
                  {deliveryFeeCents > 0 && (
                    <div className="flex justify-between">
                      <span>Delivery Fee</span>
                      <span>{formatCents(deliveryFeeCents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 text-sm font-extrabold text-ink">
                    <span>Total</span>
                    <span>{formatCents(totalCents)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !selectedStore}
                  className="w-full rounded-btn py-3.5 text-sm font-extrabold shadow-md transition hover:opacity-95 disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--color-primary)",
                    color: "var(--color-primary-fg)",
                  }}
                >
                  {submitting
                    ? "Placing Order..."
                    : `Place ${effectiveFulfillment === "delivery" ? "Delivery" : "Pickup"} Order · ${formatCents(totalCents)}`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
