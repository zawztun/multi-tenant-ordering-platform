import { NextRequest, NextResponse } from "next/server";
import {
  getTenantConfig,
  listTenants,
  resolveTenantId,
  updateTenantTheme,
} from "@/lib/data-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("all") === "true") {
    return NextResponse.json({ tenants: listTenants() });
  }

  const tenantParam = searchParams.get("tenantId") || searchParams.get("tenant");
  const host = request.headers.get("host");
  const tenantId = resolveTenantId(tenantParam, host);
  const tenant = getTenantConfig(tenantId);

  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  return NextResponse.json({ tenant });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const tenantId = resolveTenantId(body.tenantId, request.headers.get("host"));
    const updated = updateTenantTheme(
      tenantId,
      body.themeConfig ?? {},
      body.businessName,
      body.tagline
    );
    if (!updated) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }
    return NextResponse.json({ tenant: updated });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
