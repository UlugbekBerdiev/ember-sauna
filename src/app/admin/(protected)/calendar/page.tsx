import { requireAdmin } from "@/lib/admin-session";
import { listCalendarBlocks } from "@/lib/calendar-blocks";
import { formatAdminDate } from "@/components/admin/admin-ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar blocks" };

const errors: Record<string, string> = {
  dates: "Choose a valid start date and an end date on or after it.",
  not_found: "That block was already removed.",
  database: "The admin database is unavailable. Reload and try again.",
  retry: "Reload the page and try again.",
};

export default async function AdminCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; removed?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const blocks = await listCalendarBlocks();
  const notice = params.error ? errors[params.error] ?? errors.database : "";
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Calendar</h1>
        </div>
        <span>{blocks.length} block{blocks.length === 1 ? "" : "s"}</span>
      </div>

      <section className="admin-panel">
        <h2>Block dates</h2>
        <p>
          Blocked days show as booked on the public booking calendar and cannot be selected at checkout.
          Existing booking holds and completed pickups are unchanged.
        </p>
        {params.created === "1" && <p>Those dates are now blocked.</p>}
        {params.removed === "1" && <p>That block was removed.</p>}
        {notice && <p className="field-error">{notice}</p>}
        <form className="form-grid" action="/admin/calendar/create" method="post">
          <div className="field">
            <label htmlFor="startDate">Start date</label>
            <input className="input" id="startDate" name="startDate" type="date" defaultValue={today} required />
          </div>
          <div className="field">
            <label htmlFor="endDate">End date</label>
            <input className="input" id="endDate" name="endDate" type="date" defaultValue={today} required />
          </div>
          <div className="field full">
            <label htmlFor="reason">Reason (optional)</label>
            <input className="input" id="reason" name="reason" maxLength={200} placeholder="Maintenance, private event, holiday…" />
          </div>
          <div className="full">
            <button className="button" type="submit">Block dates</button>
          </div>
        </form>
      </section>

      <section className="admin-panel">
        <div className="admin-block-head">
          <span>Dates</span>
          <span>Reason</span>
          <span>Added</span>
          <span></span>
        </div>
        {blocks.length === 0 && <p className="admin-empty">No blocked dates yet.</p>}
        {blocks.map((block) => (
          <div className="admin-block-row" key={block.id}>
            <strong>
              {formatBlockRange(block.startDate, block.endDate)}
            </strong>
            <span>{block.reason || "—"}</span>
            <span>{formatAdminDate(block.createdAt)}</span>
            <form action="/admin/calendar/remove" method="post">
              <input type="hidden" name="id" value={block.id} />
              <button className="button button-small button-outline" type="submit">Unblock</button>
            </form>
          </div>
        ))}
      </section>
    </>
  );
}

function formatBlockRange(startDate: string, endDate: string) {
  const start = formatDayLabel(startDate);
  if (startDate === endDate) return start;
  return `${start} – ${formatDayLabel(endDate)}`;
}

function formatDayLabel(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}
