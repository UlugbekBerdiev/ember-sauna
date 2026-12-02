import { requireAdmin } from "@/lib/admin-session";
import { CalendarBlockError, deleteCalendarBlock } from "@/lib/calendar-blocks";
import { isNextRedirect, redirectTo, rejectsCrossSitePost } from "@/lib/form-post";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (rejectsCrossSitePost(request)) return redirectTo(request, "/admin/calendar", { error: "retry" });
  await requireAdmin();
  const form = await request.formData();
  try {
    await deleteCalendarBlock(String(form.get("id") ?? ""));
    return redirectTo(request, "/admin/calendar", { removed: "1" });
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    const code = error instanceof CalendarBlockError ? error.code : "database";
    return redirectTo(request, "/admin/calendar", {
      error: code === "not_found" ? "not_found" : "database",
    });
  }
}
