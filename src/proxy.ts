import { NextResponse } from "next/server";

export function proxy() {
  // Authentication is intentionally deferred per the product build order.
  // This only keeps the preview UI navigable; protected API handlers and RLS
  // must continue enforcing authorization independently.
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
