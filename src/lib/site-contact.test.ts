import { describe, expect, it } from "vitest";
import {
  FREE_DELIVERY_COPY,
  FREE_DELIVERY_MILES,
  OVER_RADIUS_DELIVERY_FEE_COPY,
  OVER_RADIUS_FEE_PER_MILE_USD,
  SERVICE_AREA_BUTTON_LABEL,
  SERVICE_AREA_HUB,
  SERVICE_AREA_REGIONS,
  SERVICE_AREA_STATES,
  serviceAreaHref,
} from "./site-contact";

describe("service area contact constants", () => {
  it("keeps the Damascus free-delivery hub at 30 miles with a $2/mi one-way fee beyond", () => {
    expect(FREE_DELIVERY_MILES).toBe(30);
    expect(OVER_RADIUS_FEE_PER_MILE_USD).toBe(2);
    expect(SERVICE_AREA_HUB.label).toBe("Damascus, MD");
    expect(SERVICE_AREA_HUB.freeDeliveryMiles).toBe(30);
    expect(OVER_RADIUS_DELIVERY_FEE_COPY).toMatch(/\$2 per mile one-way/i);
    expect(FREE_DELIVERY_COPY).toMatch(/free up to 30 miles/i);
    expect(FREE_DELIVERY_COPY).toContain(OVER_RADIUS_DELIVERY_FEE_COPY);
  });

  it("lists MD VA WV DC and builds deep links", () => {
    expect(SERVICE_AREA_REGIONS.map((region) => region.code)).toEqual(["MD", "VA", "WV", "DC"]);
    expect(SERVICE_AREA_STATES).toBe("MD · VA · WV · DC");
    expect(SERVICE_AREA_BUTTON_LABEL).toBe("Service - MD VA DC WV");
    expect(serviceAreaHref()).toBe("/service-area");
    expect(serviceAreaHref("va")).toBe("/service-area#va");
  });
});
