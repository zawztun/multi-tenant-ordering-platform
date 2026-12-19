export type FontPreset = "sans" | "display" | "serif";
export type RadiusPreset = "sharp" | "rounded" | "pill";
export type FulfillmentType = "pickup" | "delivery";

export interface ThemeConfig {
  primaryColor: string;
  primaryFg: string;
  accentColor: string;
  accentFg: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  fontPreset: FontPreset;
  borderRadius: RadiusPreset;
  logoEmoji: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
}

export interface FeatureFlags {
  enableDelivery: boolean;
  enablePickup: boolean;
  showNutrition: boolean;
  showOrderTracker: boolean;
}

export interface Tenant {
  tenantId: string;
  slug: string;
  businessName: string;
  tagline: string;
  domain: string;
  themeConfig: ThemeConfig;
  featureFlags: FeatureFlags;
}

export interface Store {
  storeId: string;
  tenantId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  lat: number;
  lng: number;
  hoursText: string;
  supportsPickup: boolean;
  supportsDelivery: boolean;
  estimatedPrepMins: number;
  isActive: boolean;
}

export interface StoreWithDistance extends Store {
  distanceKm: number;
  drivingEtaMins: number;
}

export interface Category {
  categoryId: string;
  tenantId: string;
  name: string;
  slug: string;
  icon: string;
  sortOrder: number;
}

export interface ModifierOption {
  optionId: string;
  name: string;
  priceDeltaCents: number;
  caloriesDelta?: number;
  isDefault?: boolean;
}

export interface ModifierGroup {
  groupId: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  options: ModifierOption[];
}

export interface MenuItem {
  itemId: string;
  tenantId: string;
  categoryId: string;
  name: string;
  description: string;
  basePriceCents: number;
  calories: number;
  allergens: string[];
  imageKey: string;
  badge?: string;
  isFeatured: boolean;
  isAvailable: boolean;
  modifierGroups: ModifierGroup[];
}

export interface CartSelection {
  groupId: string;
  groupName: string;
  optionIds: string[];
  optionNames: string[];
  priceDeltaCents: number;
}

export interface CartItem {
  cartItemId: string;
  tenantId: string;
  itemId: string;
  name: string;
  imageKey: string;
  basePriceCents: number;
  quantity: number;
  selections: CartSelection[];
  unitTotalCents: number;
  specialInstructions?: string;
}

export interface CreateOrderRequest {
  tenantId: string;
  storeId: string;
  customerName: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  items: {
    itemId: string;
    quantity: number;
    selectedOptions: Record<string, string[]>;
    specialInstructions?: string;
  }[];
}

export interface OrderLineSummary {
  itemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  modifiersSummary: string[];
  specialInstructions?: string;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  tenantId: string;
  storeId: string;
  storeName: string;
  customerName: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  status: "confirmed" | "preparing" | "ready" | "out_for_delivery" | "completed";
  items: OrderLineSummary[];
  subtotalCents: number;
  taxCents: number;
  deliveryFeeCents: number;
  totalAmountCents: number;
  estimatedReadyMins: number;
  createdAt: string;
}
