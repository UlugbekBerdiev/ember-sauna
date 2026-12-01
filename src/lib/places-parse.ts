import type { StructuredAddress } from "@/lib/places-types";

export class PlacesParseError extends Error {
  constructor(message: string) {
    super(message);
  }
}

type GoogleAddressComponent = {
  long_name?: string;
  short_name?: string;
  types?: string[];
};

export type GooglePlaceDetails = {
  place_id?: string;
  formatted_address?: string;
  address_components?: GoogleAddressComponent[];
};

export function parseStructuredAddress(result: GooglePlaceDetails): StructuredAddress {
  const components = result.address_components ?? [];
  const get = (...types: string[]) => {
    const match = components.find((component) =>
      types.every((type) => component.types?.includes(type)));
    return {
      long: match?.long_name?.trim() ?? "",
      short: match?.short_name?.trim() ?? "",
    };
  };

  const streetNumber = get("street_number").long;
  const route = get("route").long;
  const address = [streetNumber, route].filter(Boolean).join(" ").trim();
  const city = get("locality", "political").long
    || get("sublocality_level_1", "political").long
    || get("neighborhood", "political").long
    || get("postal_town", "political").long;
  const state = get("administrative_area_level_1", "political").short.toUpperCase();
  const zip = get("postal_code").long.slice(0, 5);
  const placeId = (result.place_id ?? "").trim();
  const label = (result.formatted_address ?? "").trim();

  if (!placeId || address.length < 4 || city.length < 2 || !/^[A-Z]{2}$/.test(state) || !/^\d{5}$/.test(zip)) {
    throw new PlacesParseError("Choose a full street address from the suggestions.");
  }

  return {
    placeId,
    label: label || `${address}, ${city}, ${state} ${zip}`,
    address,
    city,
    state,
    zip,
  };
}

export function composeDeliveryAddress(street: string, unit?: string) {
  const base = street.trim();
  const suite = (unit ?? "").trim().slice(0, 40);
  if (!suite) return base;
  return `${base}, ${suite}`;
}
