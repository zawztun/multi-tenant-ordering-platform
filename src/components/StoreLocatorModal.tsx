"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  X,
} from "lucide-react";
import { PRESET_LOCATIONS } from "@/lib/geo";
import { StoreWithDistance } from "@/lib/types";
import { usePlatform } from "./PlatformProvider";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    google?: any;
  }
}

export function StoreLocatorModal() {
  const {
    activeTenant,
    stores,
    selectedStore,
    userLocation,
    isStoreModalOpen,
    setIsStoreModalOpen,
    setSelectedStore,
    updateLocation,
    detectBrowserLocation,
  } = usePlatform();

  const [query, setQuery] = useState("");
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  // Load Google Maps JS API dynamically only when a key is provided
  useEffect(() => {
    if (!isStoreModalOpen || !googleApiKey) return;
    if (window.google?.maps) {
      setGoogleMapsLoaded(true);
      return;
    }

    const existing = document.getElementById("google-maps-sdk");
    if (existing) return;

    const script = document.createElement("script");
    script.id = "google-maps-sdk";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      googleApiKey
    )}&libraries=places`;
    script.async = true;
    script.onload = () => setGoogleMapsLoaded(true);
    document.head.appendChild(script);
  }, [googleApiKey, isStoreModalOpen]);

  // Render Google Map & Places Autocomplete when loaded
  useEffect(() => {
    if (!isStoreModalOpen || !googleMapsLoaded || !window.google?.maps || !mapContainerRef.current) {
      return;
    }

    const gmaps = window.google.maps;
    const map = new gmaps.Map(mapContainerRef.current, {
      center: { lat: userLocation.lat, lng: userLocation.lng },
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
    });

    new gmaps.Marker({
      position: { lat: userLocation.lat, lng: userLocation.lng },
      map,
      title: "Your Location",
    });

    stores.forEach((store) => {
      const marker = new gmaps.Marker({
        position: { lat: store.lat, lng: store.lng },
        map,
        title: store.name,
      });
      marker.addListener("click", () => {
        setSelectedStore(store);
      });
    });

    if (searchInputRef.current && gmaps.places) {
      const autocomplete = new gmaps.places.Autocomplete(searchInputRef.current, {
        fields: ["geometry", "formatted_address", "name"],
      });
      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        const loc = place.geometry?.location;
        if (loc) {
          void updateLocation(
            loc.lat(),
            loc.lng(),
            place.formatted_address || place.name || "Selected Address"
          );
        }
      });
    }
  }, [googleMapsLoaded, isStoreModalOpen, setSelectedStore, stores, updateLocation, userLocation]);

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRESET_LOCATIONS;
    return PRESET_LOCATIONS.filter(
      (p) =>
        p.label.toLowerCase().includes(q) || p.sublabel.toLowerCase().includes(q)
    );
  }, [query]);

  // Compute SVG bounding coordinates for the built-in interactive vector map
  const mapBounds = useMemo(() => {
    const lats = [userLocation.lat, ...stores.map((s) => s.lat)];
    const lngs = [userLocation.lng, ...stores.map((s) => s.lng)];
    const minLat = Math.min(...lats) - 0.012;
    const maxLat = Math.max(...lats) + 0.012;
    const minLng = Math.min(...lngs) - 0.015;
    const maxLng = Math.max(...lngs) + 0.015;
    return { minLat, maxLat, minLng, maxLng };
  }, [stores, userLocation]);

  const projectPoint = (lat: number, lng: number) => {
    const xPct =
      ((lng - mapBounds.minLng) / Math.max(0.001, mapBounds.maxLng - mapBounds.minLng)) *
      100;
    const yPct =
      (1 -
        (lat - mapBounds.minLat) /
          Math.max(0.001, mapBounds.maxLat - mapBounds.minLat)) *
      100;
    return {
      left: `${Math.min(90, Math.max(10, xPct))}%`,
      top: `${Math.min(88, Math.max(12, yPct))}%`,
    };
  };

  if (!isStoreModalOpen) return null;

  const handleUseMyLocation = async () => {
    setDetecting(true);
    setGeoStatus(null);
    const result = await detectBrowserLocation();
    setDetecting(false);
    if (!result.ok) {
      setGeoStatus(result.message ?? "Unable to detect location.");
    } else {
      setGeoStatus("Location updated to your current coordinates.");
    }
  };

  const handleSelectStore = (store: StoreWithDistance) => {
    setSelectedStore(store);
    setIsStoreModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Store Locator"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-theme bg-surface shadow-2xl border border-black/10">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-ink">
              Find a {activeTenant?.businessName ?? "Store"} Near You
            </h2>
            <p className="text-xs text-muted">
              Showing open branches sorted by distance from{" "}
              <span className="font-semibold text-ink">{userLocation.label}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsStoreModalOpen(false)}
            className="rounded-full p-2 text-muted hover:bg-black/5 hover:text-ink"
            aria-label="Close store locator"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Geolocation Bar */}
        <div className="border-b border-black/10 bg-canvas/60 px-6 py-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  googleApiKey
                    ? "Enter street address, city, or zip (Google Places)..."
                    : "Search NYC neighborhood (Midtown, SoHo, Brooklyn, Queens)..."
                }
                className="w-full rounded-btn border border-black/15 bg-surface py-2.5 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={detecting}
              className="inline-flex items-center justify-center gap-2 rounded-btn border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm font-bold text-primary transition hover:bg-primary/15 disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4" />
              {detecting ? "Locating..." : "Use My Location"}
            </button>
          </div>

          {/* Quick Neighborhood Pills */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted mr-1">
              Quick Areas:
            </span>
            {filteredPresets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setQuery("");
                  setGeoStatus(null);
                  void updateLocation(preset.lat, preset.lng, preset.label);
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  userLocation.label === preset.label
                    ? "bg-primary text-primary-fg"
                    : "bg-surface border border-black/10 text-ink/80 hover:border-primary/40"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {geoStatus && (
            <p className="mt-2 text-xs font-medium text-primary">{geoStatus}</p>
          )}
        </div>

        {/* Body: Interactive Map + Branch Cards */}
        <div className="grid flex-1 overflow-y-auto md:grid-cols-12">
          {/* Store List */}
          <div className="divide-y divide-black/10 overflow-y-auto p-4 md:col-span-6 max-h-[430px]">
            {stores.length === 0 ? (
              <div className="rounded-theme border border-dashed border-black/15 p-6 text-center text-sm text-muted">
                No active stores found within 50 km of this location.
              </div>
            ) : (
              stores.map((store, idx) => {
                const isSelected = selectedStore?.storeId === store.storeId;
                return (
                  <div
                    key={store.storeId}
                    className={`py-3.5 first:pt-1 last:pb-1 transition ${
                      isSelected ? "bg-primary/[0.04] -mx-2 px-2 rounded-btn" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <h3 className="font-heading text-sm font-bold text-ink">
                            {store.name}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {store.address}, {store.city}, {store.state} {store.postalCode}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-full bg-black/5 px-2.5 py-1 text-xs font-bold text-ink">
                        {store.distanceKm} km
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Navigation className="h-3.5 w-3.5 text-primary" />~
                        {store.drivingEtaMins} min drive
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {store.estimatedPrepMins} min prep
                      </span>
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {store.supportsDelivery ? "Pickup & Delivery" : "Pickup Only"}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-[11px] text-muted">{store.hoursText}</span>
                      <button
                        type="button"
                        onClick={() => handleSelectStore(store)}
                        className="inline-flex items-center gap-1.5 rounded-btn px-3 py-1.5 text-xs font-bold transition"
                        style={
                          isSelected
                            ? {
                                backgroundColor: "var(--color-accent)",
                                color: "var(--color-accent-fg)",
                              }
                            : {
                                backgroundColor: "var(--color-primary)",
                                color: "var(--color-primary-fg)",
                              }
                        }
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Selected
                          </>
                        ) : (
                          "Order Here"
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Interactive Map Panel */}
          <div className="relative min-h-[300px] border-t border-black/10 md:col-span-6 md:border-l md:border-t-0 bg-slate-100">
            {googleApiKey ? (
              <div ref={mapContainerRef} className="h-full min-h-[360px] w-full" />
            ) : (
              <div className="relative h-full min-h-[360px] w-full overflow-hidden bg-gradient-to-br from-sky-50 via-slate-50 to-emerald-50 p-4">
                {/* Subtle street grid pattern */}
                <div
                  className="absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)",
                    backgroundSize: "36px 36px",
                  }}
                />
                {/* Hudson / East River stylized ribbons */}
                <div className="pointer-events-none absolute -left-8 top-0 h-full w-14 -rotate-6 bg-sky-200/50 blur-[1px]" />
                <div className="pointer-events-none absolute right-14 top-0 h-full w-10 rotate-12 bg-sky-200/45 blur-[1px]" />

                {/* Map Legend */}
                <div className="relative z-10 flex items-center justify-between rounded-btn bg-white/90 px-3 py-2 text-[11px] shadow-sm backdrop-blur">
                  <span className="font-semibold text-ink">
                    Interactive Store Map ({stores.length} open branches)
                  </span>
                  <span className="text-muted">Click any pin to select</span>
                </div>

                {/* User Location Pin */}
                <div
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                  style={projectPoint(userLocation.lat, userLocation.lng)}
                  title={`You: ${userLocation.label}`}
                >
                  <div className="relative flex h-6 w-6 items-center justify-center">
                    <span className="absolute h-8 w-8 animate-ping rounded-full bg-blue-500/30" />
                    <span className="h-4 w-4 rounded-full border-2 border-white bg-blue-600 shadow" />
                  </div>
                </div>

                {/* Store Pins */}
                {stores.map((store, idx) => {
                  const pos = projectPoint(store.lat, store.lng);
                  const isSelected = selectedStore?.storeId === store.storeId;
                  return (
                    <button
                      key={store.storeId}
                      type="button"
                      onClick={() => setSelectedStore(store)}
                      style={pos}
                      className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-transform ${
                        isSelected ? "scale-110 z-30" : "hover:scale-110"
                      }`}
                    >
                      <div
                        className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold shadow-md border-2 border-white"
                        style={{
                          backgroundColor: isSelected
                            ? "var(--color-primary)"
                            : "#171717",
                          color: "#FFFFFF",
                        }}
                      >
                        <MapPin className="h-3 w-3" />
                        <span>{idx + 1}</span>
                      </div>
                      <div className="mt-1 hidden whitespace-nowrap rounded bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-ink shadow group-hover:block">
                        {store.name} · {store.distanceKm} km
                      </div>
                    </button>
                  );
                })}

                <div className="absolute bottom-3 left-3 right-3 z-10 rounded-btn bg-white/90 px-3 py-2 text-[11px] text-muted shadow-sm backdrop-blur">
                  Add <code className="font-mono text-ink">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in{" "}
                  <code className="font-mono text-ink">.env.local</code> to switch to live Google Maps + Places Autocomplete.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
