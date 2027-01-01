"use client";

import { useEffect, useState } from "react";
import { GAME_CATALOGUE, type GameListing } from "./games";

const CONFIG_URL = "https://thrones-admin-free-server.onrender.com/api/app-config";

function validateCatalogue(value: unknown): GameListing[] | null {
  if (!Array.isArray(value) || value.length > 40) return null;
  const seen = new Set<string>();
  const games: GameListing[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const game = raw as Record<string, unknown>;
    const slug = typeof game.slug === "string" ? game.slug : "";
    if (!/^[a-z0-9-]{2,48}$/.test(slug) || seen.has(slug)) return null;
    seen.add(slug);
    if (typeof game.title !== "string" || typeof game.shortTitle !== "string" ||
      typeof game.description !== "string" || typeof game.longDescription !== "string" ||
      !["Multiplayer Contest", "Strategy", "Arcade"].includes(String(game.category)) ||
      typeof game.icon !== "string" || !["green", "purple", "blue", "orange"].includes(String(game.artTheme)) ||
      !["available", "coming-soon"].includes(String(game.status)) || game.entryType !== "free-contest" ||
      typeof game.route !== "string" || typeof game.playersLabel !== "string" ||
      typeof game.scheduleLabel !== "string" || !Array.isArray(game.features) ||
      game.features.some((item) => typeof item !== "string")) return null;
    // Do not allow remote config to activate an unbuilt or unverified game route.
    if (game.status === "available" && (slug !== "worms-arena" || game.route !== "/gaming/games/snake")) return null;
    const prizes = Array.isArray(game.prizes) ? game.prizes.slice(0, 3).flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const prize = item as Record<string, unknown>;
      return typeof prize.rank === "string" && typeof prize.amount === "string"
        ? [{ rank: prize.rank.slice(0, 20), amount: prize.amount.slice(0, 20) }] : [];
    }) : undefined;
    games.push({
      slug, title: game.title.slice(0, 80), shortTitle: game.shortTitle.slice(0, 48),
      description: game.description.slice(0, 240), longDescription: game.longDescription.slice(0, 1200),
      category: game.category as GameListing["category"], icon: game.icon.slice(0, 12),
      artTheme: game.artTheme as GameListing["artTheme"], status: game.status as GameListing["status"],
      entryType: "free-contest", playersLabel: game.playersLabel.slice(0, 100),
      scheduleLabel: game.scheduleLabel.slice(0, 100), route: game.route,
      features: game.features.slice(0, 12).map((item: string) => item.slice(0, 180)), prizes,
    });
  }
  return games;
}

export function useGameCatalogue() {
  const [games, setGames] = useState<GameListing[]>(GAME_CATALOGUE);
  useEffect(() => {
    let active = true;
    fetch(CONFIG_URL, { cache: "no-store", signal: AbortSignal.timeout(5000) })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        if (!active || !payload || typeof payload !== "object") return;
        const config = (payload as Record<string, unknown>).config;
        if (!config || typeof config !== "object" || Array.isArray(config)) return;
        const catalogue = validateCatalogue((config as Record<string, unknown>)["gaming.catalogue"]);
        if (catalogue && active) setGames(catalogue);
      }).catch(() => {});
    return () => { active = false; };
  }, []);
  return games;
}
