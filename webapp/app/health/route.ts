/**
 * Liveness probe for the platform proxy.
 *
 * Deliberately dependency-free: it must answer 200 even when the external API
 * backend is unreachable, because it reports that this process is serving, not
 * that downstream services are healthy. No redirects, no auth, no database.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json(
    { status: "ok", service: "riva-web" },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}
