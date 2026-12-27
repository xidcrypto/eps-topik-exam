import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIpFromHeaders, recordPageView } from "@/server/services/visitors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  path: z.string().min(1).max(500),
  referrer: z.string().max(500).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const result = await recordPageView({
      path: parsed.data.path,
      referrer: parsed.data.referrer ?? request.headers.get("referer"),
      userAgent: request.headers.get("user-agent"),
      ip: clientIpFromHeaders(request.headers),
    });

    return NextResponse.json(
      { ok: true, recorded: result.recorded },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    // Never fail the page for analytics.
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
