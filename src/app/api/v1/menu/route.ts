import { NextRequest, NextResponse } from "next/server";
import {
  createMenuItem,
  getMenuForTenant,
  resolveTenantId,
  toggleMenuItemAvailability,
} from "@/lib/data-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = resolveTenantId(
    searchParams.get("tenantId") || searchParams.get("tenant"),
    request.headers.get("host")
  );
  const storeId = searchParams.get("storeId");
  const menu = getMenuForTenant(tenantId, storeId);
  return NextResponse.json(menu);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const tenantId = resolveTenantId(body.tenantId, request.headers.get("host"));
    if (!body.name || !body.categoryId || typeof body.basePriceCents !== "number") {
      return NextResponse.json(
        { error: "name, categoryId, and basePriceCents are required" },
        { status: 400 }
      );
    }
    const created = createMenuItem(tenantId, {
      categoryId: String(body.categoryId),
      name: String(body.name),
      description: String(body.description || "Freshly prepared daily."),
      basePriceCents: Number(body.basePriceCents),
      calories: Number(body.calories || 450),
      allergens: Array.isArray(body.allergens) ? body.allergens : [],
      badge: body.badge,
      isFeatured: Boolean(body.isFeatured),
    });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const tenantId = resolveTenantId(body.tenantId, request.headers.get("host"));
    const updated = toggleMenuItemAvailability(
      tenantId,
      String(body.itemId),
      Boolean(body.isAvailable)
    );
    if (!updated) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
