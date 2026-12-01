import "server-only";

import { checkDeliveryZip, requireEligibleDeliveryZip } from "@/lib/delivery-zip";
import {
  composeDeliveryAddress,
  parseStructuredAddress,
  PlacesParseError,
  type GooglePlaceDetails,
} from "@/lib/places-parse";
import type { AddressSuggestion, StructuredAddress } from "@/lib/places-types";

export type { AddressSuggestion, StructuredAddress };
export { composeDeliveryAddress, parseStructuredAddress };

export class PlacesError extends Error {
  constructor(
    readonly code: "config" | "query" | "place" | "details" | "delivery-area" | "zip" | "upstream",
    message: string,
  ) {
    super(message);
  }
}

type GooglePrediction = {
  description?: string;
  place_id?: string;
};

function placesApiKey() {
  return (process.env.GOOGLE_PLACES_API_KEY ?? "").trim();
}

export function placesConfigured() {
  return placesApiKey().length > 0;
}

function requirePlacesKey() {
  const key = placesApiKey();
  if (!key) {
    throw new PlacesError(
      "config",
      "Address lookup is not configured. Set GOOGLE_PLACES_API_KEY on the server.",
    );
  }
  return key;
}

export async function suggestAddresses(
  query: string,
  options: { sessionToken?: string; zipBias?: string } = {},
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  const key = requirePlacesKey();
  const params = new URLSearchParams({
    input: trimmed.slice(0, 120),
    key,
    types: "address",
    components: "country:us",
    language: "en",
    location: "39.0840,-77.1528",
    radius: "70000",
  });
  if (options.sessionToken) params.set("sessiontoken", options.sessionToken.slice(0, 64));
  // zipBias is accepted for API compatibility; location/radius covers the service area.
  if (options.zipBias && !/^\d{5}$/.test(options.zipBias)) {
    throw new PlacesError("query", "Delivery ZIP is invalid.");
  }

  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/autocomplete/json?${params}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new PlacesError("upstream", "Address suggestions are temporarily unavailable.");
  }
  const payload = await response.json() as {
    status?: string;
    error_message?: string;
    predictions?: GooglePrediction[];
  };
  if (payload.status === "ZERO_RESULTS") return [];
  if (payload.status !== "OK") {
    throw new PlacesError(
      "upstream",
      payload.error_message || "Address suggestions are temporarily unavailable.",
    );
  }
  return (payload.predictions ?? [])
    .filter((item): item is GooglePrediction & { place_id: string; description: string } =>
      Boolean(item.place_id && item.description))
    .slice(0, 8)
    .map((item) => ({
      placeId: item.place_id,
      label: item.description,
    }));
}

export async function resolvePlaceAddress(
  placeId: string,
  options: { sessionToken?: string; expectedZip?: string } = {},
): Promise<StructuredAddress> {
  const id = placeId.trim();
  if (!/^[\w-]{10,200}$/.test(id)) {
    throw new PlacesError("place", "Choose a suggested address from the list.");
  }
  const key = requirePlacesKey();
  const params = new URLSearchParams({
    place_id: id,
    key,
    fields: "place_id,formatted_address,address_component",
    language: "en",
  });
  if (options.sessionToken) params.set("sessiontoken", options.sessionToken.slice(0, 64));

  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?${params}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new PlacesError("upstream", "That address could not be verified.");
  }
  const payload = await response.json() as {
    status?: string;
    error_message?: string;
    result?: GooglePlaceDetails;
  };
  if (payload.status !== "OK" || !payload.result) {
    throw new PlacesError(
      "details",
      payload.error_message || "That address could not be verified.",
    );
  }

  let structured: StructuredAddress;
  try {
    structured = parseStructuredAddress(payload.result);
  } catch (error) {
    if (error instanceof PlacesParseError) {
      throw new PlacesError("details", error.message);
    }
    throw error;
  }

  if (options.expectedZip) {
    const expected = requireEligibleDeliveryZip(options.expectedZip);
    if (structured.zip !== expected) {
      throw new PlacesError(
        "zip",
        "That address is not in your verified delivery ZIP. Check eligibility again for a different ZIP.",
      );
    }
  } else {
    const zipResult = checkDeliveryZip(structured.zip);
    if (zipResult.status !== "eligible") {
      throw new PlacesError(
        zipResult.status === "outside" ? "delivery-area" : "zip",
        zipResult.message,
      );
    }
  }
  return structured;
}
