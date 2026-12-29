import type { NextConfig } from "next";
import { NOINDEX_PATHS } from "./src/lib/site-map";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Keep private routes (admin, API, checkout steps, agreement invites) out of
  // search results. Authentication still guards them; this only stops indexing.
  async headers() {
    return NOINDEX_PATHS.map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg", "stripe"],
  outputFileTracingIncludes: {
    "/admin/**": ["./prisma/migrations/**/*"],
    "/admin/login": ["./prisma/migrations/**/*"],
    "/admin/setup": ["./prisma/migrations/**/*"],
    "/admin/promo": ["./prisma/migrations/**/*"],
    "/admin/promo/create": ["./prisma/migrations/**/*"],
    "/admin/promo/retire": ["./prisma/migrations/**/*"],
    "/admin/calendar": ["./prisma/migrations/**/*"],
    "/admin/calendar/create": ["./prisma/migrations/**/*"],
    "/admin/calendar/remove": ["./prisma/migrations/**/*"],
    "/api/availability": ["./prisma/migrations/**/*"],
    "/api/checkout/promo": ["./prisma/migrations/**/*"],
    "/api/checkout/redeem": ["./prisma/migrations/**/*"],
    "/api/checkout/payment-intent": ["./prisma/migrations/**/*"],
    "/api/checkout/complete": ["./prisma/migrations/**/*"],
    "/api/checkout/config": ["./prisma/migrations/**/*"],
    "/api/stripe/webhook": ["./prisma/migrations/**/*"],
  },
};

export default nextConfig;
