import { NextResponse } from "next/server";
import { PlacesError, suggestAddresses } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = String(url.searchParams.get("q") ?? "");
  const sessionToken = String(url.searchParams.get("sessionToken") ?? "");
  const zipBias = String(url.searchParams.get("zip") ?? "");
  if (query.trim().length < 3) {
    return NextResponse.json({ suggestions: [] });
  }
  try {
    const suggestions = await suggestAddresses(query, { sessionToken, zipBias });
    return NextResponse.json({ suggestions });
  } catch (error) {
    return placesResponse(error);
  }
}

function placesResponse(error: unknown) {
  if (error instanceof PlacesError) {
    const status = error.code === "config" ? 503 : 400;
    return NextResponse.json({ error: error.code, message: error.message }, { status });
  }
  return NextResponse.json(
    { error: "upstream", message: "Address suggestions are temporarily unavailable." },
    { status: 503 },
  );
}
