"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import "./NotificationBell.css";

export default function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadUnreadCount() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        if (active) setCount(0);
        return;
      }

      const { count: unread, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", data.user.id)
        .eq("is_read", false);

      if (!error && active) {
        setCount(unread || 0);
      }
    }

    loadUnreadCount();

    const interval = setInterval(loadUnreadCount, 30000);

    const handleFocus = () => loadUnreadCount();

    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  return (
    <Link
      href="/notifications"
      className="thrones-notification-bell"
      aria-label={`Notifications, ${count} unread`}
    >
      <svg
        width="23"
        height="23"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>

      {count > 0 && (
        <span className="thrones-notification-badge">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}