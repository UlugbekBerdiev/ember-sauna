import { redirect } from "next/navigation";

/** Legacy rental-policy URL; the full electronic agreement lives at /agreement. */
export default function PolicyRedirectPage() {
  redirect("/agreement");
}
