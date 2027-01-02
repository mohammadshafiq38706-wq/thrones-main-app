"use client";


import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import "./search.css";

type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  views: number;
  category: string;
};

type Creator = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};

const categories = [
  "All",
  "Entertainment",
  "Gaming",
  "Music",
  "Education",
  "Technology",
  "Sports",
  "Comedy",
  "Lifestyle",
];

export default function SearchPage() {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const [videos, setVideos] = useState<Video[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [trendingHashtags, setTrendingHashtags] = useState<{ hashtag: string; usage_count: number }[]>([]);

  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function initialize() {
      const { data: trendingTags } = await supabase.rpc("get_thrones_trending_hashtags", { p_limit: 12 });
      setTrendingHashtags((trendingTags || []) as { hashtag: string; usage_count: number }[]);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUserId(user.id);
        loadRecentSearches(user.id);
      }

      const params = new URLSearchParams(window.location.search);
      const initialQuery = params.get("q") || "";

      if (initialQuery.trim()) {
        setQuery(initialQuery);
        performSearch(initialQuery, "All");
      }
    }

    initialize();
  }, []);

  async function loadRecentSearches(id: string) {
    const { data } = await supabase
      .from("search_history")
      .select("search_query")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(8);

    if (data) {
      setRecentSearches(
        [...new Set(data.map((item) => item.search_query))]
      );
    }
  }

  async function saveSearch(term: string) {
    if (!userId) return;

    await supabase.from("search_history").insert({
      user_id: userId,
      search_query: term,
    });

    loadRecentSearches(userId);
  }

  async function performSearch(
    term: string,
    selectedCategory: string
  ) {
    const cleanTerm = term.trim();

    if (!cleanTerm) return;

    setLoading(true);
    setSearched(true);

    const videoQuery = supabase
      .from("videos")
      .select(
        "id,user_id,title,description,thumbnail_url,views,category"
      )
      .eq("status", "published")
      .or(
        `title.ilike.%${cleanTerm}%,description.ilike.%${cleanTerm}%`
      )
      .order("created_at", { ascending: false })
      .limit(30);

    const creatorQuery = supabase
      .from("profiles")
      .select("id,username,display_name,avatar_url")
      .or(
        `username.ilike.%${cleanTerm}%,display_name.ilike.%${cleanTerm}%`
      )
      .limit(20);

    const [videoResult, creatorResult] = await Promise.all([
      videoQuery,
      creatorQuery,
    ]);

    if (videoResult.error || creatorResult.error) {
      setVideos([]);
      setCreators([]);
      setLoading(false);
      return;
    }

    const videoRows = (videoResult.data || []).filter((item) => Boolean(item.user_id));
    const creatorIds = [...new Set(videoRows.map((item) => item.user_id))];
    const { data: videoCreators, error: videoCreatorsError } = creatorIds.length
      ? await supabase.from("profiles").select("id").in("id", creatorIds)
      : { data: [], error: null };

    if (videoCreatorsError) {
      setVideos([]);
      setCreators([]);
      setLoading(false);
      return;
    }

    const validCreatorIds = new Set((videoCreators || []).map((creator) => creator.id));
    let foundVideos = videoRows.filter((item) => validCreatorIds.has(item.user_id));

    if (selectedCategory !== "All") {
      foundVideos = foundVideos.filter(
        (item) => item.category === selectedCategory
      );
    }

    setVideos(foundVideos);
    setCreators(creatorResult.data || []);

    await saveSearch(cleanTerm);

    setLoading(false);
  }

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const term = query.trim();

    if (!term) return;

    if (term.startsWith("#")) { router.push(`/hashtag/${encodeURIComponent(term.slice(1).toLowerCase())}`); return; }
    router.replace(`/search?q=${encodeURIComponent(term)}`);

    await performSearch(term, category);
  }

  function handleRecentSearch(term: string) {
    setQuery(term);
    router.replace(`/search?q=${encodeURIComponent(term)}`);
    performSearch(term, category);
  }

  async function clearHistory() {
    if (!userId) return;

    const { error } = await supabase
      .from("search_history")
      .delete()
      .eq("user_id", userId);

    if (!error) setRecentSearches([]);
  }

  return (
    <main className="thrones-search">
      <PageBuilderScreenContent screen="search" />

      <header className="search-header">
        <Link href="/" className="search-logo">
          THRONES<span>.</span>
        </Link>

        <Link href="/profile" className="search-profile">
          My Profile
        </Link>
      </header>

      <section className="search-container">

        <div className="search-heading">
          <span>DISCOVER THRONES</span>
          <h1>Search Anything<span>.</span></h1>
          <p>Find videos, creators and new content.</p>
        </div>

        {trendingHashtags.length > 0 && (
          <section className="recent-searches trending-hashtags">
            <div className="search-section-title"><h2>Trending Hashtags</h2><span>Last 30 days</span></div>
            <div className="recent-search-list">
              {trendingHashtags.map((item) => <Link key={item.hashtag} href={"/hashtag/" + encodeURIComponent(item.hashtag)}>#{item.hashtag} <small>{item.usage_count}</small></Link>)}
            </div>
          </section>
        )}

        <form
          className="search-form"
          onSubmit={handleSearch}
        >
          <span>⌕</span>

          <input
            type="search"
            placeholder="Search videos, creators or #hashtags..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={100}
          />

          <button type="submit">
            Search
          </button>
        </form>

        <div className="search-categories">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "active" : ""}
              onClick={() => {
                setCategory(item);

                if (query.trim()) {
                  performSearch(query, item);
                }
              }}
            >
              {item}
            </button>
          ))}
        </div>

        {!searched && recentSearches.length > 0 && (
          <section className="recent-searches">
            <div className="search-section-title">
              <h2>Recent Searches</h2>

              <button onClick={clearHistory}>
                Clear All
              </button>
            </div>

            <div className="recent-search-list">
              {recentSearches.map((term, index) => (
                <button
                  key={`${term}-${index}`}
                  onClick={() => handleRecentSearch(term)}
                >
                  ↗ {term}
                </button>
              ))}
            </div>
          </section>
        )}

        {loading && (
          <div className="search-loading">
            <div className="search-spinner" />
            <p>Searching THRONES...</p>
          </div>
        )}

        {!loading && searched && (
          <>

            <section className="search-results">

              <h2>Videos</h2>

              {videos.length === 0 ? (
                <p className="search-empty">
                  No videos found.
                </p>
              ) : (
                <div className="search-video-grid">
                  {videos.map((item) => (
                    <Link
                      href={`/watch/${item.id}`}
                      className="search-video-card"
                      key={item.id}
                    >
                      {item.thumbnail_url ? (
                        <img
                          src={item.thumbnail_url}
                          alt={item.title}
                        />
                      ) : (
                        <div className="search-placeholder">
                          ▶
                        </div>
                      )}

                      <div className="search-video-info">
                        <h3>{item.title}</h3>

                        <p>
                          {Number(item.views || 0).toLocaleString()} views
                          {" · "}
                          {item.category || "Entertainment"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

            </section>

            <section className="search-results">

              <h2>Creators</h2>

              {creators.length === 0 ? (
                <p className="search-empty">
                  No creators found.
                </p>
              ) : (
                <div className="search-creator-grid">
                  {creators.map((creator) => (
                    <Link
                      href={`/user/${creator.id}`}
                      className="search-creator-card"
                      key={creator.id}
                    >
                      {creator.avatar_url ? (
                        <img
                          src={creator.avatar_url}
                          alt={creator.display_name || "Creator"}
                        />
                      ) : (
                        <div className="search-creator-placeholder">
                          {(creator.display_name || "T")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}

                      <div>
                        <h3>
                          {creator.display_name || "THRONES Creator"}
                        </h3>

                        <p>
                          @{creator.username || "thronesuser"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

            </section>

          </>
        )}

      </section>

      <nav className="search-bottom-nav">
        <Link href="/">Home</Link>
        <Link href="/search" className="active">Search</Link>
        <Link href="/create">Create</Link>
        <Link href="/shorts">Shorts</Link>
        <Link href="/profile">Profile</Link>
      </nav>

    </main>
  );
}