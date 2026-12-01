import { NextResponse } from "next/server";
import { sendContactMessage } from "@/lib/contact-email";
import { rejectsCrossSitePost } from "@/lib/form-post";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (rejectsCrossSitePost(request)) {
    return NextResponse.json({ error: "retry", message: "Refresh and try again." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid", message: "Check the form and try again." }, { status: 400 });
  }

  const result = await sendContactMessage({
    name: String(body.name ?? ""),
    email: String(body.email ?? ""),
    phone: String(body.phone ?? ""),
    message: String(body.message ?? ""),
  });

  if (result.skipped === "invalid") {
    return NextResponse.json(
      { error: "invalid", message: "Add your name, a valid email, and a message." },
      { status: 400 },
    );
  }
  if (result.skipped === "unconfigured" || result.skipped === "missing_recipient") {
    console.error("[contact] Resend is not configured for contact form delivery");
    return NextResponse.json(
      { error: "unavailable", message: "Messaging is temporarily unavailable. Please call us." },
      { status: 503 },
    );
  }
  if (!result.sent) {
    return NextResponse.json(
      { error: "send", message: "Your message could not be sent. Please try again or call us." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
