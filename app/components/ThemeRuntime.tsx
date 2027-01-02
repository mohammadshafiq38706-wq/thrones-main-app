"use client";

import { useEffect } from "react";
import { supabase } from "../lib/supabase";

type PreferenceEvent = CustomEvent<{ theme?: string }>;

function applyTheme(theme: string) {
  const normalized = theme === "light" ? "light" : theme === "dark" ? "dark" : "midnight_royal";
  document.documentElement.dataset.theme = normalized;
  window.localStorage.setItem("thrones-theme", normalized);
}

export default function ThemeRuntime() {
  useEffect(() => {
    const savedTheme = window.localStorage.getItem("thrones-theme");
    if (savedTheme) applyTheme(savedTheme);
    const motion = window.localStorage.getItem("thrones-motion-preference");
    document.documentElement.dataset.motion = motion === "enhanced" || motion === "reduced" ? motion : "standard";

    const onPreferenceChange = (event: Event) => {
      const detail = (event as PreferenceEvent).detail;
      if (detail?.theme) applyTheme(detail.theme);
    };
    window.addEventListener("thrones:preferences", onPreferenceChange);

    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active || !user) return;
      const { data } = await supabase.from("user_settings").select("theme").eq("user_id", user.id).maybeSingle();
      if (active && data?.theme) applyTheme(data.theme);
    })();

    return () => {
      active = false;
      window.removeEventListener("thrones:preferences", onPreferenceChange);
    };
  }, []);

  return null;
}
