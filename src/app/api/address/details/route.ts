import { NextResponse } from "next/server";
import { PlacesError, resolvePlaceAddress } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const placeId = String(url.searchParams.get("placeId") ?? "");
  const sessionToken = String(url.searchParams.get("sessionToken") ?? "");
  const expectedZip = String(url.searchParams.get("zip") ?? "");
  try {
    const address = await resolvePlaceAddress(placeId, {
      sessionToken,
      expectedZip: expectedZip || undefined,
    });
    return NextResponse.json({ address });
  } catch (error) {
    return placesResponse(error);
  }
}

function placesResponse(error: unknown) {
  if (error instanceof PlacesError) {
    const status = error.code === "config" || error.code === "upstream" ? 503 : 400;
    return NextResponse.json({ error: error.code, message: error.message }, { status });
  }
  return NextResponse.json(
    { error: "upstream", message: "That address could not be verified." },
    { status: 503 },
  );
}
