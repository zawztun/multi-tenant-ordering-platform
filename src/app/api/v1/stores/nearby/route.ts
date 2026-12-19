import { NextRequest, NextResponse } from "next/server";
import {
  getNearbyStores,
  resolveTenantId,
  toggleStoreStatus,
} from "@/lib/data-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = resolveTenantId(
    searchParams.get("tenantId") || searchParams.get("tenant"),
    request.headers.get("host")
  );

  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const radiusParam = searchParams.get("radius");

  const lat = latParam ? parseFloat(latParam) : 40.7484;
  const lng = lngParam ? parseFloat(lngParam) : -73.9857;
  const radius = radiusParam ? parseFloat(radiusParam) : 50;

  const stores = getNearbyStores(tenantId, lat, lng, radius);
  return NextResponse.json({
    tenantId,
    origin: { lat, lng, radiusKm: radius },
    stores,
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const tenantId = resolveTenantId(body.tenantId, request.headers.get("host"));
    const updated = toggleStoreStatus(
      tenantId,
      String(body.storeId),
      Boolean(body.isActive)
    );
    if (!updated) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }
    return NextResponse.json({ store: updated });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
