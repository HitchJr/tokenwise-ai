/**
 * GET /api/health — a quick status check for the site owner.
 *
 * Only reports yes/no and which storage is in use. It never returns keys,
 * URLs or anything secret, so it's safe to leave public.
 */
import { aiAvailable } from "@/lib/ai";
import { botCheckEnabled, storageStatus } from "@/lib/guard";

export async function GET() {
  return Response.json(
    {
      ok: true,
      ai: aiAvailable() ? "configured" : "demo-mode",
      storage: await storageStatus(),
      botCheck: botCheckEnabled() ? "on" : "off",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
