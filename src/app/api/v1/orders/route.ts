import { NextRequest, NextResponse } from "next/server";
import {
  createOrder,
  listOrdersForTenant,
  resolveTenantId,
} from "@/lib/data-store";
import { CreateOrderRequest } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tenantId = resolveTenantId(
    searchParams.get("tenantId") || searchParams.get("tenant"),
    request.headers.get("host")
  );
  const orders = listOrdersForTenant(tenantId);
  return NextResponse.json({ tenantId, orders });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateOrderRequest;
    const tenantId = resolveTenantId(body.tenantId, request.headers.get("host"));
    const result = createOrder({
      ...body,
      tenantId,
    });
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ order: result.order }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid order payload" }, { status: 400 });
  }
}
