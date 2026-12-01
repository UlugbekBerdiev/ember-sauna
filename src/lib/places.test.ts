import { describe, expect, it } from "vitest";
import { composeDeliveryAddress, parseStructuredAddress, PlacesParseError } from "./places-parse";

describe("parseStructuredAddress", () => {
  it("maps Google place components into structured US address fields", () => {
    const parsed = parseStructuredAddress({
      place_id: "ChIJTestPlaceId0001",
      formatted_address: "21401 Stringtown Rd, Clarksburg, MD 20871, USA",
      address_components: [
        { long_name: "21401", short_name: "21401", types: ["street_number"] },
        { long_name: "Stringtown Road", short_name: "Stringtown Rd", types: ["route"] },
        { long_name: "Clarksburg", short_name: "Clarksburg", types: ["locality", "political"] },
        { long_name: "Maryland", short_name: "MD", types: ["administrative_area_level_1", "political"] },
        { long_name: "20871", short_name: "20871", types: ["postal_code"] },
        { long_name: "United States", short_name: "US", types: ["country", "political"] },
      ],
    });

    expect(parsed).toEqual({
      placeId: "ChIJTestPlaceId0001",
      label: "21401 Stringtown Rd, Clarksburg, MD 20871, USA",
      address: "21401 Stringtown Road",
      city: "Clarksburg",
      state: "MD",
      zip: "20871",
    });
  });

  it("rejects incomplete place details without a street address", () => {
    expect(() => parseStructuredAddress({
      place_id: "ChIJCityOnly",
      formatted_address: "Clarksburg, MD, USA",
      address_components: [
        { long_name: "Clarksburg", short_name: "Clarksburg", types: ["locality", "political"] },
        { long_name: "Maryland", short_name: "MD", types: ["administrative_area_level_1", "political"] },
        { long_name: "20871", short_name: "20871", types: ["postal_code"] },
      ],
    })).toThrowError(PlacesParseError);
  });
});

describe("composeDeliveryAddress", () => {
  it("keeps unit out of the autocomplete street string until persistence", () => {
    expect(composeDeliveryAddress("21401 Stringtown Road")).toBe("21401 Stringtown Road");
    expect(composeDeliveryAddress("21401 Stringtown Road", "Apt 2B")).toBe(
      "21401 Stringtown Road, Apt 2B",
    );
  });
});
