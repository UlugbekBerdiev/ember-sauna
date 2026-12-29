import type { Metadata } from "next";
import "./globals.css";
import { JsonLd } from "@/components/json-ld";
import { Tracking } from "@/components/tracking";
import { siteJsonLd } from "@/lib/seo";
import { BookingProvider } from "@/lib/booking-store";
import { TAG_MANAGER_HOST, tagManagerId, tagManagerScript } from "@/lib/tag-manager";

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
  const tagManager = tagManagerId();
  return (
    <html lang="en">
      <head>
        {/* Google's Tag Manager install code goes high in the <head>; it runs as the page loads. */}
        {tagManager ? (
          <script id="google-tag-manager" dangerouslySetInnerHTML={{ __html: tagManagerScript(tagManager, TAG_MANAGER_HOST) }} />
        ) : null}
      </head>
      <body>
        <JsonLd data={siteJsonLd()} />
        <BookingProvider>{children}</BookingProvider>
        <Tracking />
      </body>
    </html>
  );
}
