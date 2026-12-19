import fs from "fs";
import path from "path";
import {
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_STORES,
  INITIAL_TENANTS,
} from "./seed-data";
import { rankStoresByDistance } from "./geo";
import {
  Category,
  CreateOrderRequest,
  MenuItem,
  Order,
  OrderLineSummary,
  Store,
  StoreWithDistance,
  Tenant,
  ThemeConfig,
} from "./types";

interface PlatformDatabase {
  tenants: Tenant[];
  stores: Store[];
  categories: Category[];
  menuItems: MenuItem[];
  orders: Order[];
}

const DB_FILE_PATH = path.join(process.cwd(), ".data", "platform-db.json");

function createInitialDb(): PlatformDatabase {
  return {
    tenants: structuredClone(INITIAL_TENANTS),
    stores: structuredClone(INITIAL_STORES),
    categories: structuredClone(INITIAL_CATEGORIES),
    menuItems: structuredClone(INITIAL_MENU_ITEMS),
    orders: [],
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __platformDb: PlatformDatabase | undefined;
}

function loadDb(): PlatformDatabase {
  if (globalThis.__platformDb) {
    return globalThis.__platformDb;
  }

  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as PlatformDatabase;
      if (parsed.tenants?.length && parsed.stores?.length && parsed.menuItems?.length) {
        globalThis.__platformDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed data if local file is missing or invalid
  }

  const fresh = createInitialDb();
  globalThis.__platformDb = fresh;
  saveDb(fresh);
  return fresh;
}

function saveDb(db: PlatformDatabase): void {
  globalThis.__platformDb = db;
  try {
    const dir = path.dirname(DB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Ignore read-only filesystem errors in serverless environments
  }
}

export function resolveTenantId(requested?: string | null, host?: string | null): string {
  const db = loadDb();
  if (requested) {
    const match = db.tenants.find(
      (t) => t.tenantId === requested || t.slug === requested
    );
    if (match) return match.tenantId;
  }
  if (host) {
    const cleanHost = host.split(":")[0].toLowerCase();
    const byDomain = db.tenants.find(
      (t) =>
        t.domain.toLowerCase() === cleanHost ||
        cleanHost.startsWith(`${t.slug}.`)
    );
    if (byDomain) return byDomain.tenantId;
  }
  return db.tenants[0].tenantId;
}

export function listTenants(): Tenant[] {
  return loadDb().tenants;
}

export function getTenantConfig(tenantId: string): Tenant | null {
  const db = loadDb();
  return db.tenants.find((t) => t.tenantId === tenantId || t.slug === tenantId) ?? null;
}

export function updateTenantTheme(
  tenantId: string,
  partialTheme: Partial<ThemeConfig>,
  businessName?: string,
  tagline?: string
): Tenant | null {
  const db = loadDb();
  const tenant = db.tenants.find((t) => t.tenantId === tenantId);
  if (!tenant) return null;

  tenant.themeConfig = {
    ...tenant.themeConfig,
    ...partialTheme,
  };
  if (businessName !== undefined && businessName.trim()) {
    tenant.businessName = businessName.trim();
  }
  if (tagline !== undefined && tagline.trim()) {
    tenant.tagline = tagline.trim();
  }

  saveDb(db);
  return tenant;
}

export function getNearbyStores(
  tenantId: string,
  lat?: number,
  lng?: number,
  radiusKm = 50
): StoreWithDistance[] {
  const db = loadDb();
  // Strict tenant isolation
  const tenantStores = db.stores.filter((s) => s.tenantId === tenantId);
  const effectiveLat = typeof lat === "number" && !Number.isNaN(lat) ? lat : 40.7484;
  const effectiveLng = typeof lng === "number" && !Number.isNaN(lng) ? lng : -73.9857;
  return rankStoresByDistance(tenantStores, effectiveLat, effectiveLng, radiusKm);
}

export function toggleStoreStatus(
  tenantId: string,
  storeId: string,
  isActive: boolean
): Store | null {
  const db = loadDb();
  const store = db.stores.find(
    (s) => s.tenantId === tenantId && s.storeId === storeId
  );
  if (!store) return null;
  store.isActive = isActive;
  saveDb(db);
  return store;
}

export function getMenuForTenant(tenantId: string, storeId?: string | null) {
  const db = loadDb();
  const categories = db.categories
    .filter((c) => c.tenantId === tenantId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const items = db.menuItems.filter((item) => item.tenantId === tenantId);
  const store = storeId
    ? db.stores.find((s) => s.tenantId === tenantId && s.storeId === storeId) ?? null
    : null;

  return {
    tenantId,
    store,
    categories,
    items,
  };
}

export function getMenuItemById(tenantId: string, itemId: string): MenuItem | null {
  const db = loadDb();
  return (
    db.menuItems.find(
      (item) => item.tenantId === tenantId && item.itemId === itemId
    ) ?? null
  );
}

export function createMenuItem(
  tenantId: string,
  payload: {
    categoryId: string;
    name: string;
    description: string;
    basePriceCents: number;
    calories: number;
    allergens?: string[];
    badge?: string;
    isFeatured?: boolean;
  }
): MenuItem {
  const db = loadDb();
  const item: MenuItem = {
    itemId: `item-${Date.now().toString(36)}`,
    tenantId,
    categoryId: payload.categoryId,
    name: payload.name.trim(),
    description: payload.description.trim(),
    basePriceCents: Math.max(100, Math.round(payload.basePriceCents)),
    calories: Math.max(0, Math.round(payload.calories)),
    allergens: payload.allergens ?? [],
    imageKey: tenantId === "bite-burger" ? "burger-smash" : tenantId === "verde-bowl" ? "bowl-harissa" : "sushi-dragon",
    badge: payload.badge?.trim() || undefined,
    isFeatured: Boolean(payload.isFeatured),
    isAvailable: true,
    modifierGroups: [],
  };
  db.menuItems.push(item);
  saveDb(db);
  return item;
}

export function toggleMenuItemAvailability(
  tenantId: string,
  itemId: string,
  isAvailable: boolean
): MenuItem | null {
  const db = loadDb();
  const item = db.menuItems.find(
    (m) => m.tenantId === tenantId && m.itemId === itemId
  );
  if (!item) return null;
  item.isAvailable = isAvailable;
  saveDb(db);
  return item;
}

export function listOrdersForTenant(tenantId: string): Order[] {
  const db = loadDb();
  return db.orders
    .filter((o) => o.tenantId === tenantId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function createOrder(
  payload: CreateOrderRequest
): { order?: Order; error?: string } {
  const db = loadDb();
  const tenant = db.tenants.find((t) => t.tenantId === payload.tenantId);
  if (!tenant) {
    return { error: "Invalid tenantId." };
  }

  const store = db.stores.find(
    (s) => s.tenantId === tenant.tenantId && s.storeId === payload.storeId
  );
  if (!store || !store.isActive) {
    return { error: "Selected store is unavailable for this tenant." };
  }

  if (payload.fulfillmentType === "delivery" && !store.supportsDelivery) {
    return { error: "Selected store does not support delivery." };
  }
  if (payload.fulfillmentType === "delivery" && !payload.deliveryAddress?.trim()) {
    return { error: "Delivery address is required for delivery orders." };
  }
  if (!payload.customerName?.trim()) {
    return { error: "Customer name is required." };
  }
  if (!payload.items?.length) {
    return { error: "Order must contain at least one item." };
  }

  const lineSummaries: OrderLineSummary[] = [];
  let subtotalCents = 0;

  for (const line of payload.items) {
    const item = db.menuItems.find(
      (m) => m.tenantId === tenant.tenantId && m.itemId === line.itemId
    );
    if (!item || !item.isAvailable) {
      return { error: `Item '${line.itemId}' is unavailable.` };
    }

    const quantity = Math.max(1, Math.min(25, Math.floor(line.quantity || 1)));
    let modifierDeltaCents = 0;
    const modifiersSummary: string[] = [];

    for (const group of item.modifierGroups) {
      const chosenIds = line.selectedOptions?.[group.groupId] ?? [];
      if (chosenIds.length < group.minSelect) {
        return {
          error: `Please select at least ${group.minSelect} option for "${group.name}" on ${item.name}.`,
        };
      }
      if (chosenIds.length > group.maxSelect) {
        return {
          error: `Too many options selected for "${group.name}" on ${item.name}.`,
        };
      }

      for (const optId of chosenIds) {
        const option = group.options.find((o) => o.optionId === optId);
        if (!option) {
          return { error: `Invalid modifier option '${optId}' on ${item.name}.` };
        }
        modifierDeltaCents += option.priceDeltaCents;
        modifiersSummary.push(option.name);
      }
    }

    const unitPriceCents = item.basePriceCents + modifierDeltaCents;
    const lineTotalCents = unitPriceCents * quantity;
    subtotalCents += lineTotalCents;

    lineSummaries.push({
      itemId: item.itemId,
      name: item.name,
      quantity,
      unitPriceCents,
      lineTotalCents,
      modifiersSummary,
      specialInstructions: line.specialInstructions?.trim() || undefined,
    });
  }

  const taxCents = Math.round(subtotalCents * 0.08875);
  const deliveryFeeCents = payload.fulfillmentType === "delivery" ? 399 : 0;
  const totalAmountCents = subtotalCents + taxCents + deliveryFeeCents;

  const order: Order = {
    orderId: `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    orderNumber: `#${Math.floor(1000 + Math.random() * 9000)}`,
    tenantId: tenant.tenantId,
    storeId: store.storeId,
    storeName: store.name,
    customerName: payload.customerName.trim(),
    customerEmail: payload.customerEmail?.trim() || undefined,
    fulfillmentType: payload.fulfillmentType,
    deliveryAddress:
      payload.fulfillmentType === "delivery"
        ? payload.deliveryAddress?.trim()
        : undefined,
    status: "confirmed",
    items: lineSummaries,
    subtotalCents,
    taxCents,
    deliveryFeeCents,
    totalAmountCents,
    estimatedReadyMins:
      payload.fulfillmentType === "delivery"
        ? store.estimatedPrepMins + 18
        : store.estimatedPrepMins,
    createdAt: new Date().toISOString(),
  };

  db.orders.unshift(order);
  saveDb(db);
  return { order };
}
