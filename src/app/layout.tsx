import type { Metadata } from "next";
import "./globals.css";
import { MetaPixel } from "@/components/meta-pixel";
import { BookingProvider } from "@/lib/booking-store";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.mobilesaunarent.com"),
  title: { default: "Ember Sauna Co.", template: "%s | Ember Sauna Co." },
  description: "Wood-fired mobile sauna rentals serving Germantown, Gaithersburg, and nearby Maryland communities.",
  openGraph: {
    title: "Ember Sauna Co.",
    description: "Wood-fired mobile sauna rentals serving Germantown, Gaithersburg, and nearby Maryland communities.",
    siteName: "Ember Sauna Co.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <BookingProvider>{children}</BookingProvider>
        <MetaPixel />
      </body>
    </html>
  );
}
