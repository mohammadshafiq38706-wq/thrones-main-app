export type GameCategory = "Multiplayer Contest" | "Strategy" | "Arcade";

export type GameListing = {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  longDescription: string;
  category: GameCategory;
  icon: string;
  artTheme: "green" | "purple" | "blue" | "orange";
  status: "available" | "coming-soon";
  entryType: "free-contest";
  playersLabel: string;
  scheduleLabel: string;
  route: string;
  features: string[];
  prizes?: { rank: string; amount: string }[];
};

/**
 * Single source of truth for the public Gaming Portal catalogue.
 * New games can be added here after their route, gameplay and backend are ready.
 * Coming-soon entries are intentionally not playable.
 */
export const GAME_CATALOGUE: GameListing[] = [
  {
    slug: "worms-arena",
    title: "THRONES Worms Arena",
    shortTitle: "Worms Arena",
    description: "Survive, collect food and compete against real players.",
    longDescription:
      "Enter scheduled, free-to-enter contests. Match groups feed one shared global leaderboard, with results verified by the authoritative Arena server.",
    category: "Multiplayer Contest",
    icon: "🐍",
    artTheme: "green",
    status: "available",
    entryType: "free-contest",
    playersLabel: "Up to 50 players per group",
    scheduleLabel: "Daily · 8:00 AM–12:00 AM IST",
    route: "/gaming/games/snake",
    features: [
      "Real human players only — no AI opponents",
      "Free contest entry",
      "One shared global leaderboard across match groups",
      "Owner-funded prizes, subject to admin approval",
    ],
    prizes: [
      { rank: "1st", amount: "₹25" },
      { rank: "2nd", amount: "₹15" },
      { rank: "3rd", amount: "₹10" },
    ],
  },
];

export function getGameBySlug(slug: string): GameListing | undefined {
  return GAME_CATALOGUE.find((game) => game.slug === slug);
}

export function getAvailableGames(): GameListing[] {
  return GAME_CATALOGUE.filter((game) => game.status === "available");
}
