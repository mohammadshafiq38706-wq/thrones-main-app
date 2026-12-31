import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 30;

const OWNER_HOST = "thrones-admin-free-server.onrender.com";

function safeText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text ? text.slice(0, maxLength) : undefined;
}

export async function GET() {
  const fallback = {
    ok: true,
    enabled: false,
    version: 0,
    features: {} as Record<string, boolean>,
    banner: {},
  };

  const configuredUrl = process.env.OWNER_CONTROL_API_URL;
  if (!configuredUrl) return NextResponse.json(fallback);

  try {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" || url.hostname !== OWNER_HOST) {
      return NextResponse.json(fallback);
    }

    const response = await fetch(new URL("/api/app-config", url), {
      headers: { Accept: "application/json" },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return NextResponse.json(fallback);

    const raw: unknown = await response.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json(fallback);
    }

    const data = raw as {
      ok?: unknown;
      version?: unknown;
      features?: unknown;
      config?: unknown;
    };
    if (data.ok !== true) return NextResponse.json(fallback);

    const rawFeatures =
      data.features && typeof data.features === "object" && !Array.isArray(data.features)
        ? (data.features as Record<string, unknown>)
        : {};
    const rawConfig =
      data.config && typeof data.config === "object" && !Array.isArray(data.config)
        ? (data.config as Record<string, unknown>)
        : {};

    const features: Record<string, boolean> = {};
    if (typeof rawFeatures["home.gaming_banner"] === "boolean") {
      features.homeGamingBanner = rawFeatures["home.gaming_banner"];
    }

    const banner = {
      eyebrow: safeText(rawConfig["home.gaming_banner.eyebrow"], 70),
      title: safeText(rawConfig["home.gaming_banner.title"], 70),
      description: safeText(rawConfig["home.gaming_banner.description"], 220),
      ctaLabel: safeText(rawConfig["home.gaming_banner.cta_label"], 32),
      note: safeText(rawConfig["home.gaming_banner.note"], 80),
    };

    return NextResponse.json({
      ok: true,
      enabled: true,
      version: typeof data.version === "number" && Number.isFinite(data.version) ? data.version : 0,
      features,
      banner,
    });
  } catch {
    return NextResponse.json(fallback);
  }
}
