import { NextRequest, NextResponse } from "next/server";
import { getMenuItemById, resolveTenantId } from "@/lib/data-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await context.params;
  const { searchParams } = new URL(request.url);
  const tenantId = resolveTenantId(
    searchParams.get("tenantId") || searchParams.get("tenant"),
    request.headers.get("host")
  );
  const item = getMenuItemById(tenantId, itemId);
  if (!item) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }
  return NextResponse.json({ item });
}
