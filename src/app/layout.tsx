import type { Metadata } from "next";
import "./globals.css";
import { JsonLd } from "@/components/json-ld";
import { Tracking } from "@/components/tracking";
import { siteJsonLd } from "@/lib/seo";
import { BookingProvider } from "@/lib/booking-store";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.mobilesaunarent.com"),
  title: { default: "Ember Sauna Co.", template: "%s | Ember Sauna Co." },
  description: "Wood-fired mobile sauna rentals with free delivery up to 30 miles from Damascus, MD.",
  openGraph: {
    title: "Ember Sauna Co.",
    description: "Wood-fired mobile sauna rentals with free delivery up to 30 miles from Damascus, MD.",
    siteName: "Ember Sauna Co.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <JsonLd data={siteJsonLd()} />
        <BookingProvider>{children}</BookingProvider>
        <Tracking />
      </body>
    </html>
  );
}
