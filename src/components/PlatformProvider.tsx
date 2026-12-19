"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { themeToCssVars } from "@/lib/theme";
import {
  CartItem,
  Category,
  FulfillmentType,
  MenuItem,
  Order,
  StoreWithDistance,
  Tenant,
} from "@/lib/types";

interface UserLocation {
  lat: number;
  lng: number;
  label: string;
}

interface PlatformContextValue {
  tenants: Tenant[];
  activeTenant: Tenant | null;
  categories: Category[];
  menuItems: MenuItem[];
  stores: StoreWithDistance[];
  selectedStore: StoreWithDistance | null;
  userLocation: UserLocation;
  fulfillmentType: FulfillmentType;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalCents: number;
  isLoading: boolean;
  isCartOpen: boolean;
  isStoreModalOpen: boolean;
  lastOrder: Order | null;
  switchTenant: (tenantId: string) => Promise<void>;
  setSelectedStore: (store: StoreWithDistance) => void;
  updateLocation: (lat: number, lng: number, label: string) => Promise<void>;
  detectBrowserLocation: () => Promise<{ ok: boolean; message?: string }>;
  setFulfillmentType: (mode: FulfillmentType) => void;
  addToCart: (item: CartItem) => void;
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  setIsCartOpen: (open: boolean) => void;
  setIsStoreModalOpen: (open: boolean) => void;
  setLastOrder: (order: Order | null) => void;
  refreshPlatform: () => Promise<void>;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const DEFAULT_LOCATION: UserLocation = {
  lat: 40.7484,
  lng: -73.9857,
  label: "Midtown Manhattan, NY",
};

export function PlatformProvider({
  children,
  initialTenantId,
}: {
  children: React.ReactNode;
  initialTenantId?: string;
}) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [activeTenant, setActiveTenant] = useState<Tenant | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [stores, setStores] = useState<StoreWithDistance[]>([]);
  const [selectedStore, setSelectedStore] = useState<StoreWithDistance | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("pickup");
  const [cartByTenant, setCartByTenant] = useState<Record<string, CartItem[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isStoreModalOpen, setIsStoreModalOpen] = useState<boolean>(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  // Hydrate tenant-scoped carts from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mtop_carts_v1");
      if (saved) {
        setCartByTenant(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("mtop_carts_v1", JSON.stringify(cartByTenant));
    } catch {
      // ignore storage errors
    }
  }, [cartByTenant]);

  const loadTenantBundle = useCallback(
    async (tenantId: string, loc: UserLocation) => {
      setIsLoading(true);
      try {
        const [allRes, tenantRes, storesRes, menuRes] = await Promise.all([
          fetch("/api/v1/tenant/config?all=true"),
          fetch(`/api/v1/tenant/config?tenantId=${encodeURIComponent(tenantId)}`),
          fetch(
            `/api/v1/stores/nearby?tenantId=${encodeURIComponent(tenantId)}&lat=${loc.lat}&lng=${loc.lng}&radius=50`
          ),
          fetch(`/api/v1/menu?tenantId=${encodeURIComponent(tenantId)}`),
        ]);

        if (allRes.ok) {
          const allData = await allRes.json();
          setTenants(allData.tenants ?? []);
        }
        if (tenantRes.ok) {
          const tData = await tenantRes.json();
          setActiveTenant(tData.tenant ?? null);
        }
        if (storesRes.ok) {
          const sData = await storesRes.json();
          const list: StoreWithDistance[] = sData.stores ?? [];
          setStores(list);
          setSelectedStore((prev) => {
            if (prev && prev.tenantId === tenantId) {
              const matching = list.find((s) => s.storeId === prev.storeId);
              if (matching) return matching;
            }
            return list[0] ?? null;
          });
        }
        if (menuRes.ok) {
          const mData = await menuRes.json();
          setCategories(mData.categories ?? []);
          setMenuItems(mData.items ?? []);
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial bootstrap
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paramTenant =
      urlParams.get("tenant") ||
      initialTenantId ||
      localStorage.getItem("mtop_active_tenant") ||
      "sakura-roll";

    void loadTenantBundle(paramTenant, DEFAULT_LOCATION);
  }, [initialTenantId, loadTenantBundle]);

  // Inject CSS variables onto document root whenever activeTenant changes
  useEffect(() => {
    if (!activeTenant) return;
    const vars = themeToCssVars(activeTenant.themeConfig);
    const root = document.documentElement;
    Object.entries(vars).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    document.title = `${activeTenant.businessName} — Order Online`;
    try {
      localStorage.setItem("mtop_active_tenant", activeTenant.tenantId);
    } catch {
      // ignore
    }
  }, [activeTenant]);

  const switchTenant = useCallback(
    async (tenantId: string) => {
      setLastOrder(null);
      const url = new URL(window.location.href);
      url.searchParams.set("tenant", tenantId);
      window.history.replaceState({}, "", url.toString());
      await loadTenantBundle(tenantId, userLocation);
    },
    [loadTenantBundle, userLocation]
  );

  const updateLocation = useCallback(
    async (lat: number, lng: number, label: string) => {
      const nextLoc = { lat, lng, label };
      setUserLocation(nextLoc);
      if (!activeTenant) return;
      const res = await fetch(
        `/api/v1/stores/nearby?tenantId=${encodeURIComponent(activeTenant.tenantId)}&lat=${lat}&lng=${lng}&radius=50`
      );
      if (res.ok) {
        const data = await res.json();
        const list: StoreWithDistance[] = data.stores ?? [];
        setStores(list);
        if (list.length > 0) {
          setSelectedStore(list[0]);
        }
      }
    },
    [activeTenant]
  );

  const detectBrowserLocation = useCallback(async (): Promise<{
    ok: boolean;
    message?: string;
  }> => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return { ok: false, message: "Geolocation is not supported in this browser." };
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lng = Number(pos.coords.longitude.toFixed(4));
          await updateLocation(lat, lng, `My Location (${lat}, ${lng})`);
          resolve({ ok: true });
        },
        (err) => {
          resolve({
            ok: false,
            message:
              err.code === 1
                ? "Location permission denied. Search an address or pick a neighborhood below."
                : "Could not determine your GPS coordinates.",
          });
        },
        { enableHighAccuracy: false, timeout: 7000 }
      );
    });
  }, [updateLocation]);

  const currentTenantId = activeTenant?.tenantId ?? "sakura-roll";
  const cart = useMemo(
    () => cartByTenant[currentTenantId] ?? [],
    [cartByTenant, currentTenantId]
  );

  const addToCart = useCallback(
    (item: CartItem) => {
      setCartByTenant((prev) => {
        const current = prev[item.tenantId] ?? [];
        return {
          ...prev,
          [item.tenantId]: [...current, item],
        };
      });
      setIsCartOpen(true);
    },
    []
  );

  const updateCartQuantity = useCallback(
    (cartItemId: string, delta: number) => {
      setCartByTenant((prev) => {
        const current = prev[currentTenantId] ?? [];
        const next = current
          .map((ci) =>
            ci.cartItemId === cartItemId
              ? { ...ci, quantity: ci.quantity + delta }
              : ci
          )
          .filter((ci) => ci.quantity > 0);
        return { ...prev, [currentTenantId]: next };
      });
    },
    [currentTenantId]
  );

  const removeFromCart = useCallback(
    (cartItemId: string) => {
      setCartByTenant((prev) => {
        const current = prev[currentTenantId] ?? [];
        return {
          ...prev,
          [currentTenantId]: current.filter((ci) => ci.cartItemId !== cartItemId),
        };
      });
    },
    [currentTenantId]
  );

  const clearCart = useCallback(() => {
    setCartByTenant((prev) => ({ ...prev, [currentTenantId]: [] }));
  }, [currentTenantId]);

  const refreshPlatform = useCallback(async () => {
    if (!activeTenant) return;
    await loadTenantBundle(activeTenant.tenantId, userLocation);
  }, [activeTenant, loadTenantBundle, userLocation]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const cartSubtotalCents = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitTotalCents * item.quantity, 0),
    [cart]
  );

  const value: PlatformContextValue = {
    tenants,
    activeTenant,
    categories,
    menuItems,
    stores,
    selectedStore,
    userLocation,
    fulfillmentType,
    cart,
    cartCount,
    cartSubtotalCents,
    isLoading,
    isCartOpen,
    isStoreModalOpen,
    lastOrder,
    switchTenant,
    setSelectedStore,
    updateLocation,
    detectBrowserLocation,
    setFulfillmentType,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setIsCartOpen,
    setIsStoreModalOpen,
    setLastOrder,
    refreshPlatform,
  };

  return (
    <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform must be used within a PlatformProvider");
  }
  return ctx;
}
