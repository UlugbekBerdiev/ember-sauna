import Link from "next/link";
import { SERVICE_AREA_BUTTON_LABEL, SERVICE_AREA_PATH } from "@/lib/site-contact";

export function ServiceAreaLinks({
  className,
}: {
  className?: string;
}) {
  return (
    <Link
      className={["service-area-chip", className].filter(Boolean).join(" ")}
      href={SERVICE_AREA_PATH}
    >
      {SERVICE_AREA_BUTTON_LABEL}
    </Link>
  );
}
