"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { startTracking, trackContact } from "@/lib/tracking";

/** Starts ad measurement and counts taps on phone and text links. */
export function Tracking() {
  const pathname = usePathname();

  useEffect(() => {
    startTracking();
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.('a[href^="tel:"], a[href^="sms:"]');
      if (link) trackContact(link.getAttribute("href")?.startsWith("tel:") ? "call" : "text");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
