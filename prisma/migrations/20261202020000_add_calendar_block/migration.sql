CREATE TABLE IF NOT EXISTS "CalendarBlock" (
    "id" TEXT NOT NULL,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CalendarBlock_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CalendarBlock_date_order_check" CHECK ("endDate" >= "startDate"),
    CONSTRAINT "CalendarBlock_start_format_check" CHECK ("startDate" ~ '^\d{4}-\d{2}-\d{2}$'),
    CONSTRAINT "CalendarBlock_end_format_check" CHECK ("endDate" ~ '^\d{4}-\d{2}-\d{2}$')
);

CREATE INDEX IF NOT EXISTS "CalendarBlock_startDate_endDate_idx" ON "CalendarBlock"("startDate", "endDate");
