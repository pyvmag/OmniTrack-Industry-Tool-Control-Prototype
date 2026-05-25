import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import type { SessionPayload } from "@/lib/session";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "dtcs-secret-key-min-32-chars-long!!"
);

const PUBLIC_PATHS = ["/login"];
const ADMIN_PATHS = ["/master"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.next();

  const token = request.cookies.get("dtcs_session")?.value;
  if (!token) return NextResponse.redirect(new URL("/login", request.url));

  let session: SessionPayload;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    session = payload as unknown as SessionPayload;
  } catch {
    const res = NextResponse.redirect(new URL("/login", request.url));
    res.cookies.delete("dtcs_session");
    return res;
  }

  if (ADMIN_PATHS.some((p) => pathname.startsWith(p)) && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public/).*)"],
};
