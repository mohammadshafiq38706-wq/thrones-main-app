"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type UserProfile = {
  display_name: string | null;
  avatar_url: string | null;
};

export default function BottomNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const { data: authData } = await supabase.auth.getUser();
      if (!active || !authData.user) return;

      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (active && data) setProfile(data);
    }
    void loadProfile();
    return () => { active = false; };
  }, []);

  const openProfile = async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        router.push("/login?next=%2Fprofile");
        return;
      }
      router.push("/profile");
    } catch {
      router.push("/login?next=%2Fprofile");
    }
  };

  const displayName = profile?.display_name || "THRONES User";

  return (
    <nav className="thrones-bottom-nav">
      <Link href="/" className={`thrones-nav-item ${pathname === "/" ? "nav-active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>
        <span>Home</span>
      </Link>

      <Link href="/explore" className={`thrones-nav-item ${pathname.startsWith("/explore") ? "nav-active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        <span>Explore</span>
      </Link>

      <Link href="/create" className={`thrones-nav-item create-nav-item ${pathname.startsWith("/create") ? "nav-active" : ""}`}>
        <div className="create-nav-circle"><svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" /></svg></div>
        <span>Create</span>
      </Link>

      <Link href="/shorts" className={`thrones-nav-item ${pathname.startsWith("/shorts") ? "nav-active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="3" /><path d="m10 8 5 4-5 4z" /></svg>
        <span>Shorts</span>
      </Link>

      <button
        type="button"
        onClick={() => void openProfile()}
        className={`thrones-nav-item ${pathname.startsWith("/profile") ? "nav-active" : ""}`}
        aria-label="Open profile"
      >
        <div className="nav-profile-picture">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="Profile" /> : displayName.charAt(0).toUpperCase()}
        </div>
        <span>Profile</span>
      </button>
    </nav>
  );
}
