"use client";


import BottomNavigation from "./components/BottomNavigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "./lib/supabase";
import VideoFeed from "./components/VideoFeed";
import NotificationBell from "./components/NotificationBell";


type SduiSection = { id: string; type?: string; title?: string; description?: string; enabled: boolean };
type SduiHomeLayout = { headline?: string; subtitle?: string; sections: SduiSection[] };
const allowedCategories = ["All", "Trending", "Gaming", "Technology", "Entertainment", "Music", "Sports"];
function readSduiLayout(value: unknown): SduiHomeLayout | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const root = value as Record<string, unknown>;
  const layout = (root.layout && typeof root.layout === "object" ? root.layout : root) as Record<string, unknown>;
  if (!Array.isArray(layout.sections) || layout.sections.length > 20) return null;
  const sections = layout.sections.flatMap((item): SduiSection[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const section = item as Record<string, unknown>;
    if (typeof section.id !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(section.id) || typeof section.enabled !== "boolean") return [];
    return [{ id: section.id, type: typeof section.type === "string" ? section.type.slice(0, 60) : undefined, title: typeof section.title === "string" ? section.title.slice(0, 80) : undefined, description: typeof section.description === "string" ? section.description.slice(0, 180) : undefined, enabled: section.enabled }];
  });
  return { headline: typeof layout.headline === "string" ? layout.headline.slice(0, 48) : undefined, subtitle: typeof layout.subtitle === "string" ? layout.subtitle.slice(0, 90) : undefined, sections };
}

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
  const [sdui, setSdui] = useState<SduiHomeLayout | null>(null);
  const sectionEnabled = (id: string) => sdui?.sections.find((section) => section.id === id)?.enabled ?? true;
  const sectionConfig = (id: string) => sdui?.sections.find((section) => section.id === id);
  const sectionOrder = (id: string, fallback: number) => { const index = sdui?.sections.findIndex((section) => section.id === id); return index !== undefined && index >= 0 ? index + 1 : fallback; };
  const homeCategories = (() => { const configured = sectionConfig("categories")?.description?.split("·").map((item) => item.trim()).filter((item) => allowedCategories.includes(item)); return configured?.length ? configured : categories; })();

  useEffect(() => {
    let active = true;
    fetch("https://thrones-admin-free-server.onrender.com/api/app-config", { cache: "no-store", signal: AbortSignal.timeout(5000) })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => { if (active) { const layout = readSduiLayout(payload); if (layout) setSdui(layout); } })
      .catch(() => { /* Keep the built-in Home layout when Control Center is unavailable. */ });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("thronesPreview") !== "1") return;
    const onPreviewDraft = (event: Event) => {
      const detail = (event as CustomEvent<{ screen?: string; config?: { title?: string; subtitle?: string; sections?: SduiSection[] } }>).detail;
      if (detail?.screen !== "home" || !detail.config) return;
      const layout = readSduiLayout({
        headline: detail.config.title,
        subtitle: detail.config.subtitle,
        sections: detail.config.sections || [],
      });
      if (layout) setSdui(layout);
    };
    window.addEventListener("thrones-page-builder-draft", onPreviewDraft);
    const pending = (window as Window & { __THRONES_PAGE_BUILDER_DRAFT?: { screen?: string; config?: { title?: string; subtitle?: string; sections?: SduiSection[] } } }).__THRONES_PAGE_BUILDER_DRAFT;
    if (pending) onPreviewDraft(new CustomEvent("thrones-page-builder-draft", { detail: pending }));
    return () => window.removeEventListener("thrones-page-builder-draft", onPreviewDraft);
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
      const { data } = await supabase.from("stories").select("id,user_id,media_url,media_type,caption,created_at").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(60);
      if (!data?.length) return;
      const ids = [...new Set(data.map((item) => item.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", ids);
      setStories(data.map((item) => {
        const creator = profiles?.find((p: any) => p.id === item.user_id);
        return { ...item, creator: creator?.display_name || creator?.username || "THRONES Creator", avatar_url: creator?.avatar_url || null } as StoryItem;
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

      <div className="sdui-home-flow" style={{ display: "flex", flexDirection: "column" }}>
      {/* HOME INTRO — compact creator-first layout */}
      {sectionEnabled("hero") && <div style={{ order: sectionOrder("hero", 0) }}><section className="home-intro">
        <div className="home-intro-copy">
          <span className="home-kicker">YOUR WORLD, YOUR STAGE</span>
          <h1>{sdui?.headline || `Welcome back, ${displayName.split(" ")[0]}`}</h1>
          <p>{sdui?.subtitle || "Discover creators, watch what’s new and build your universe."}</p>
          <div className="home-intro-actions">
            <Link href="/explore" className="home-action-primary">Explore videos <span>↗</span></Link>
            <Link href="/create" className="home-action-secondary">＋ Create</Link>
          </div>
        </div>
        <Link href="/profile" className="home-intro-avatar" aria-label="Open your profile">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : displayName.charAt(0).toUpperCase()}
        </Link>
      </section></div>}

      {/* STORIES — 24-hour creator moments */}
      {sectionEnabled("stories") ? (
        <div style={{ order: sectionOrder("stories", 1) }}>
          <section className="home-stories-section">
            <div className="home-stories-heading">
              <strong>Stories</strong>
              <span>Moments · 24 hours</span>
            </div>
            <div className="home-stories-row">
              <Link href="/create?mode=story" className="home-story-item home-story-add">
                <span className="home-story-ring">
                  <span className="home-story-add-icon">＋</span>
                </span>
                <small>Your story</small>
              </Link>
              {stories.map((story) => (
                <button
                  type="button"
                  className="home-story-item"
                  key={story.id}
                  onClick={() => setActiveStory(story)}
                >
                  <span className="home-story-ring">
                    {story.avatar_url ? (
                      <img src={story.avatar_url} alt="" />
                    ) : (
                      <span>{story.creator.charAt(0).toUpperCase()}</span>
                    )}
                  </span>
                  <small>{story.creator}</small>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* CATEGORIES */}
      {sectionEnabled("categories") && <div style={{ order: sectionOrder("categories", 2) }}><section className="categories">

        {homeCategories.map((item) => (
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

      </section></div>}

      {/* SHORTS — independently reorderable SDUI block */}
      {sectionEnabled("shorts") && <div style={{ order: sectionOrder("shorts", 4) }}><section className="home-discovery">
        <div className="home-section-heading"><div><span>QUICK ENTERTAINMENT</span><h2>{sectionConfig("shorts")?.title || "Shorts"}</h2></div><Link href="/shorts">Watch Shorts ↗</Link></div>
        <div className="home-discovery-grid home-discovery-single"><Link href="/shorts" className="home-discovery-card"><span className="home-discovery-icon">▣</span><div><small>THRONES SHORTS</small><h3>{sectionConfig("shorts")?.title || "Shorts"}</h3><p>{sectionConfig("shorts")?.description || "Swipe into something new"}</p></div><b>↗</b></Link></div>
      </section></div>}

      {/* CREATOR SPOTLIGHT — independently reorderable SDUI block */}
      {sectionEnabled("creators") && <div style={{ order: sectionOrder("creators", 5) }}><section className="home-discovery">
        <div className="home-section-heading"><div><span>CREATOR DISCOVERY</span><h2>{sectionConfig("creators")?.title || "Creator Spotlight"}</h2></div><Link href="/explore">Discover creators ↗</Link></div>
        <div className="home-discovery-grid home-discovery-single"><Link href="/explore" className="home-discovery-card"><span className="home-discovery-icon">✦</span><div><small>CREATOR SPOTLIGHT</small><h3>{sectionConfig("creators")?.title || "Creator Spotlight"}</h3><p>{sectionConfig("creators")?.description || "Discover rising creators"}</p></div><b>↗</b></Link></div>
      </section></div>}

      {sectionEnabled("featured") && <div style={{ order: sectionOrder("featured", 3) }}>
      <section className="home-feed-heading">
        <div><span>MADE FOR DISCOVERY</span><h2>{sectionConfig("featured")?.title || "Latest videos"}</h2></div>
        <Link href="/explore">Explore feed ↗</Link>
      </section>

      {/* VIDEO FEED */}
      <VideoFeed category={category} />
      </div>}
      </div>

      {activeStory && <div className="home-story-viewer" onClick={() => setActiveStory(null)}>
        <section className="home-story-viewer-card" onClick={(event) => event.stopPropagation()}>
          <div className="home-story-viewer-top"><span>{activeStory.creator}</span><button type="button" onClick={() => setActiveStory(null)}>×</button></div>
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