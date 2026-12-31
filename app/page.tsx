"use client";


import BottomNavigation from "./components/BottomNavigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "./lib/supabase";
import VideoFeed from "./components/VideoFeed";
import NotificationBell from "./components/NotificationBell";
import gamingBanner from "./gaming-home-banner.module.css";

type OwnerHomeConfig = {
  enabled?: boolean;
  features?: { homeGamingBanner?: boolean };
  banner?: { eyebrow?: string; title?: string; description?: string; ctaLabel?: string; note?: string };
};

type StoryItem = { id: string; user_id: string; media_url: string; media_type: "image" | "video"; caption: string; created_at: string; creator: string; avatar_url: string | null; };

type UserProfile = {
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
};

const categories = [
  "All",
  "Trending",
  "Gaming",
  "Technology",
  "Entertainment",
  "Music",
  "Sports",
];

const features = [
  {
    icon: "▶",
    title: "Video Universe",
    description: "Discover videos from around the world.",
    label: "WATCH",
    href: "/explore",
  },
  {
    icon: "▣",
    title: "THRONES Shorts",
    description: "Quick entertainment. Endless discovery.",
    label: "EXPLORE",
    href: "/shorts",
  },
  {
    icon: "♛",
    title: "Gaming Arena",
    description: "Play games and compete with players.",
    label: "PLAY",
    href: "/gaming",
  },
  {
    icon: "✦",
    title: "Creator World",
    description: "Create content and grow your audience.",
    label: "CREATE",
    href: "/create",
  },
];

export default function Home() {
  const pathname = usePathname();

  const [category, setCategory] = useState("All");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [ownerHomeConfig, setOwnerHomeConfig] = useState<OwnerHomeConfig | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/owner-config", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data: OwnerHomeConfig | null) => {
        if (active && data?.enabled) setOwnerHomeConfig(data);
      })
      .catch(() => {
        // Owner Control Center is optional: the normal home experience stays available.
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    async function loadProfile() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("username, display_name, bio, avatar_url")
        .eq("id", authData.user.id)
        .single();

      if (!error && data) {
        setProfile(data);
      }
    }

    loadProfile();
    async function loadStories() {
      const { data, error } = await supabase
        .from("stories")
        .select("id,user_id,media_url,media_type,caption,created_at")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(60);

      // Never render demo, orphaned, or incomplete story records.
      if (error || !data?.length) {
        setStories([]);
        return;
      }

      const validStories = data.filter((item) =>
        Boolean(item.user_id) &&
        Boolean(item.media_url) &&
        (item.media_type === "image" || item.media_type === "video")
      );
      if (!validStories.length) {
        setStories([]);
        return;
      }

      const ids = [...new Set(validStories.map((item) => item.user_id))];
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", ids);

      if (profilesError || !profiles?.length) {
        setStories([]);
        return;
      }

      const profileById = new Map(profiles.map((item) => [item.id, item]));
      setStories(validStories.flatMap((item) => {
        const creator = profileById.get(item.user_id);
        if (!creator) return [];
        return [{
          ...item,
          creator: creator.display_name || creator.username || "Creator",
          avatar_url: creator.avatar_url || null,
        } as StoryItem];
      }));
    }
    loadStories();
  }, []);

  const displayName = profile?.display_name || "THRONES User";

  return (
    <main className="app">

      {/* HEADER */}
      <header className="topbar">

        <div className="logo">
          <span className="logo-icon">T</span>
          THRONES
        </div>

        <div className="header-actions">

          {/* SEARCH */}
          <Link href="/search" className="search">
            ⌕ Search
          </Link>

          {/* NOTIFICATION BELL */}
          <NotificationBell />

          {/* THRONES PARTNER SHORTCUT — replaces the header profile avatar */}
          <Link href="/partner-program" className="home-thrones-shortcut" aria-label="THRONES Partner Program">
            <span className="home-thrones-crown" aria-hidden="true">♛</span><span>THRONES</span>
          </Link>

        </div>

      </header>

      {/* HOME INTRO — compact creator-first layout */}
      <section className="home-intro">
        <div className="home-intro-copy">
          <span className="home-kicker">YOUR WORLD, YOUR STAGE</span>
          <h1>Welcome back, <span>{displayName.split(" ")[0]}</span></h1>
          <p>Discover creators, watch what’s new and build your universe.</p>
          <div className="home-intro-actions">
            <Link href="/explore" className="home-action-primary">Explore videos <span>↗</span></Link>
            <Link href="/create" className="home-action-secondary">＋ Create</Link>
          </div>
        </div>
        <Link href="/profile" className="home-intro-avatar" aria-label="Open your profile">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : displayName.charAt(0).toUpperCase()}
        </Link>
      </section>

      {/* FEATURED GAMING ARENA — Owner-controlled flag, with a safe local fallback */}
      {ownerHomeConfig?.features?.homeGamingBanner !== false && (
        <section className={gamingBanner.banner} aria-labelledby="home-gaming-title">
          <div className={gamingBanner.copy}>
            <span className={gamingBanner.eyebrow}>{ownerHomeConfig?.banner?.eyebrow || "THRONES EXCLUSIVE · GAMING ARENA"}</span>
            <h2 id="home-gaming-title" className={gamingBanner.title}>{ownerHomeConfig?.banner?.title || <>YOUR GAME.<br /><span>YOUR GLORY.</span></>}</h2>
            <p className={gamingBanner.description}>{ownerHomeConfig?.banner?.description || "Enter real-player contests, climb the shared leaderboard and compete for owner-funded rewards."}</p>
            <div className={gamingBanner.actions}>
              <Link href="/gaming" className={gamingBanner.cta}>{ownerHomeConfig?.banner?.ctaLabel || "Enter the Arena"} <span aria-hidden="true">↗</span></Link>
              <span className={gamingBanner.note}>{ownerHomeConfig?.banner?.note || "Daily · 8 AM–12 AM IST · No entry fee"}</span>
            </div>
          </div>
          <div className={gamingBanner.art} aria-hidden="true"><span className={gamingBanner.orbit} /><span className={gamingBanner.trophy}>♛</span><span className={gamingBanner.spark}>✦</span><span className={gamingBanner.tag}>REAL PLAYERS · NO BOTS</span></div>
        </section>
      )}

      {/* STORIES — 24-hour creator moments */}
      <section className="home-stories-section">
        <div className="home-stories-heading"><strong>Stories</strong><span>Moments · 24 hours</span></div>
        <div className="home-stories-row">
          <Link href="/create?mode=story" className="home-story-item home-story-add"><span className="home-story-ring"><span className="home-story-add-icon">＋</span></span><small>Your story</small></Link>
          {stories.map((story) => <button type="button" className="home-story-item" key={story.id} onClick={() => setActiveStory(story)}>
            <span className="home-story-ring">{story.avatar_url ? <img src={story.avatar_url} alt="" /> : <span>{story.creator.charAt(0).toUpperCase()}</span>}</span><small>{story.creator}</small>
          </button>)}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="categories">

        {categories.map((item) => (
          <button
            key={item}
            className={
              category === item
                ? "category active-category"
                : "category"
            }
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}

      </section>

      {/* DISCOVERY SHORTCUTS */}
      <section className="home-discovery">
        <div className="home-section-heading">
          <div><span>START EXPLORING</span><h2>Find your next favourite</h2></div>
          <Link href="/explore">See all ↗</Link>
        </div>
        <div className="home-discovery-grid">
          <Link href="/explore" className="home-discovery-card home-discovery-wide"><span className="home-discovery-icon">▶</span><div><small>WATCH</small><h3>Videos for you</h3><p>Explore creators and fresh uploads</p></div><b>↗</b></Link>
          <Link href="/shorts" className="home-discovery-card"><span className="home-discovery-icon">▣</span><div><small>QUICK ENTERTAINMENT</small><h3>Shorts</h3><p>Swipe into something new</p></div><b>↗</b></Link>
          <Link href="/gaming" className="home-discovery-card"><span className="home-discovery-icon">♛</span><div><small>COMPETE</small><h3>Gaming Arena</h3><p>Join the arena contests</p></div><b>↗</b></Link>
        </div>
      </section>

      <section className="home-feed-heading">
        <div><span>MADE FOR DISCOVERY</span><h2>Latest videos</h2></div>
        <Link href="/explore">Explore feed ↗</Link>
      </section>

      {/* VIDEO FEED */}
      <VideoFeed category={category} />

      {activeStory && <div className="home-story-viewer" onClick={() => setActiveStory(null)}>
        <section className="home-story-viewer-card" onClick={(event) => event.stopPropagation()}>
          <div className="home-story-progress"><span /></div>
          <div className="home-story-viewer-top">
            <div className="home-story-owner">
              <span className="home-story-owner-avatar">{activeStory.avatar_url ? <img src={activeStory.avatar_url} alt="" /> : activeStory.creator.charAt(0).toUpperCase()}</span>
              <span><strong>{activeStory.creator}</strong><small>THRONES STORY · 24H</small></span>
            </div>
            <button type="button" aria-label="Close story" onClick={() => setActiveStory(null)}>×</button>
          </div>
          {activeStory.media_type === "video" ? <video src={activeStory.media_url} autoPlay controls playsInline onEnded={() => setActiveStory(null)} /> : <img src={activeStory.media_url} alt={activeStory.caption || "Story"} />}
          {activeStory.caption && <p>{activeStory.caption}</p>}
        </section>
      </div>}

      {/* PREMIUM FLOATING NAVIGATION */}
      <nav className="thrones-bottom-nav">

        {/* HOME */}
        <Link
          href="/"
          className={`thrones-nav-item ${
            pathname === "/" ? "nav-active" : ""
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
          </svg>
          <span>Home</span>
        </Link>

        {/* EXPLORE */}
        <Link
          href="/explore"
          className={`thrones-nav-item ${
            pathname.startsWith("/explore") ? "nav-active" : ""
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <span>Explore</span>
        </Link>

        {/* CREATE */}
        <Link
          href="/create"
          className={`thrones-nav-item create-nav-item ${
            pathname.startsWith("/create") ? "nav-active" : ""
          }`}
        >
          <div className="create-nav-circle">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>
          <span>Create</span>
        </Link>

        {/* SHORTS */}
        <Link
          href="/shorts"
          className={`thrones-nav-item ${
            pathname.startsWith("/shorts") ? "nav-active" : ""
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <rect x="4" y="3" width="16" height="18" rx="3" />
            <path d="m10 8 5 4-5 4z" />
          </svg>
          <span>Shorts</span>
        </Link>

        {/* PROFILE */}
        <Link
          href="/profile"
          className={`thrones-nav-item ${
            pathname.startsWith("/profile") ? "nav-active" : ""
          }`}
        >
          <div className="nav-profile-picture">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile" />
            ) : (
              displayName.charAt(0).toUpperCase()
            )}
          </div>

          <span>Profile</span>
        </Link>

      </nav>

    </main>
  );
}
