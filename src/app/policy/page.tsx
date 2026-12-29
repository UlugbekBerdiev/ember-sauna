import { permanentRedirect } from "next/navigation";

/** Legacy rental-policy URL; the full electronic agreement lives at /agreement (308, so search engines move it). */
export default function PolicyRedirectPage() {
  permanentRedirect("/agreement");
}
