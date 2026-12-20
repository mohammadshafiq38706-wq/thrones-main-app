import { NextRequest, NextResponse } from "next/server";

const GIPHY_API_KEY = process.env.GIPHY_API_KEY;

export async function GET(request: NextRequest) {
  try {
    if (Uhy3vXR1Ls5r4VSdDyVDOn94cvIo85Tn) {
      return NextResponse.json(
        { error: "GIPHY API key is missing." },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);

    const query = searchParams.get("q")?.trim() || "";
    const type = searchParams.get("type") || "trending";

    const requestedLimit = Number(
      searchParams.get("limit") || 24
    );

    const limit = Math.min(
      Math.max(requestedLimit, 1),
      24
    );

    if (type !== "search" && type !== "trending") {
      return NextResponse.json(
        { error: "Invalid GIF request type." },
        { status: 400 }
      );
    }

    if (type === "search" && !query) {
      return NextResponse.json(
        { error: "Search query is required." },
        { status: 400 }
      );
    }

    const endpoint =
      type === "search"
        ? "https://api.giphy.com/v1/gifs/search"
        : "https://api.giphy.com/v1/gifs/trending";

    const params = new URLSearchParams({
      api_key: GIPHY_API_KEY,
      limit: String(limit),
      rating: "g",
    });

    if (type === "search") {
      params.set("q", query);
    }

    const response = await fetch(
      `${endpoint}?${params.toString()}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      console.error("GIPHY API error:", response.status);

      return NextResponse.json(
        { error: "Unable to load GIFs." },
        { status: 502 }
      );
    }

    const result = await response.json();

    const gifs = (result.data || []).map((gif: any) => ({
      id: gif.id,
      title: gif.title,
      preview:
        gif.images?.fixed_width_small?.url ||
        gif.images?.preview_gif?.url ||
        "",
      url:
        gif.images?.fixed_width?.url ||
        gif.images?.original?.url ||
        "",
      originalUrl: gif.images?.original?.url || "",
      width: gif.images?.fixed_width?.width || "",
      height: gif.images?.fixed_width?.height || "",
    }));

    return NextResponse.json({
      success: true,
      gifs,
    });
  } catch (error) {
    console.error("GIF route error:", error);

    return NextResponse.json(
      { error: "Something went wrong while loading GIFs." },
      { status: 500 }
    );
  }
}