"use client";

import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import "./notifications.css";
import NotificationBell from "../components/NotificationBell";
import BottomNavigation from "../components/BottomNavigation";

type Notification = {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  type: string;
  message: string;
  video_id: string | null;
  is_read: boolean;
  created_at: string;
};

type ArenaNotification = {
  id: string;
  notification_type: string;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
};

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};

export default function NotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [arenaNotifications, setArenaNotifications] = useState<ArenaNotification[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    setLoading(true);
    setError("");

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      router.replace("/login");
      return;
    }

    const { data, error: notificationError } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", authData.user.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (notificationError) {
      setError(notificationError.message);
      setLoading(false);
      return;
    }

    const items = (data || []) as Notification[];
    setNotifications(items);

    const { data: arenaData } = await supabase
      .from("arena_notifications")
      .select("id,notification_type,title,message,metadata,is_read,created_at")
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false })
      .limit(100);
    setArenaNotifications((arenaData || []) as ArenaNotification[]);

    const actorIds = [
      ...new Set(
        items
          .map((item) => item.actor_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    if (actorIds.length > 0) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", actorIds);

      const profileMap: Record<string, Profile> = {};

      (profileData || []).forEach((profile) => {
        profileMap[profile.id] = profile as Profile;
      });

      setProfiles(profileMap);
    }

    setLoading(false);
  }

  async function markArenaAsRead(id: string) {
    const { error } = await supabase
      .from("arena_notifications")
      .update({ is_read: true })
      .eq("id", id);
    if (!error) {
      setArenaNotifications((previous) =>
        previous.map((item) => item.id === id ? { ...item, is_read: true } : item)
      );
    }
  }

  async function markAsRead(id: string) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (!error) {
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, is_read: true } : item
        )
      );
    }
  }

  async function markAllAsRead() {
    const unreadIds = notifications
      .filter((item) => !item.is_read)
      .map((item) => item.id);

    if (unreadIds.length > 0) {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .in("id", unreadIds);

      if (!error) {
        setNotifications((previous) =>
          previous.map((item) => ({ ...item, is_read: true }))
        );
      }
    }

    const unreadArenaIds = arenaNotifications.filter((item) => !item.is_read).map((item) => item.id);
    if (unreadArenaIds.length) {
      const { error: arenaError } = await supabase.from("arena_notifications").update({ is_read: true }).in("id", unreadArenaIds);
      if (!arenaError) setArenaNotifications((previous) => previous.map((item) => ({ ...item, is_read: true })));
    }
  }

  async function openNotification(item: Notification) {
    await markAsRead(item.id);

    if (item.video_id) {
      router.push(`/watch/${item.video_id}`);
    } else if (item.actor_id) {
      router.push(`/user/${item.actor_id}`);
    }
  }

  function getIcon(type: string) {
    switch (type) {
      case "like":
        return "♥";
      case "comment":
        return "💬";
      case "follow":
        return "👤";
      case "new_video":
        return "🎬";
      default:
        return "🔔";
    }
  }

  function getTime(date: string) {
    const seconds = Math.floor(
      (Date.now() - new Date(date).getTime()) / 1000
    );

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

    return new Date(date).toLocaleDateString();
  }

  const unreadCount =
    notifications.filter((item) => !item.is_read).length +
    arenaNotifications.filter((item) => !item.is_read).length;

  return (
    <main className="notifications-page">
      <PageBuilderScreenContent screen="notifications" />
      <header className="notifications-header">
        <Link href="/" className="notifications-logo">
          THRONES<span>.</span>
        </Link>

        <h1>Notifications</h1>

        <div className="notifications-header-actions"><NotificationBell />
        <button onClick={loadNotifications} className="refresh-button">
          ↻
        </button></div>
      </header>

      <section className="notifications-container">
        <div className="notifications-title">
          <div>
            <span>YOUR ACTIVITY</span>
            <h2>Notifications 🔔</h2>
            <p>{unreadCount} unread notifications</p>
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="mark-all-button"
          >
            Mark all as read
          </button>
        </div>

        {arenaNotifications.length > 0 && (
          <div className="notifications-list" style={{ marginBottom: 18 }}>
            {arenaNotifications.map((item) => (
              <button
                key={item.id}
                className={`notification-item ${item.is_read ? "read" : "unread"}`}
                onClick={() => markArenaAsRead(item.id)}
              >
                <div className="notification-avatar">
                  <span>🏆</span>
                  <small>🎮</small>
                </div>
                <div className="notification-content">
                  <p><strong>{item.title}</strong> {item.message}</p>
                  <span>{getTime(item.created_at)}</span>
                </div>
                {!item.is_read && <div className="unread-dot" />}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="notifications-empty">
            Loading notifications...
          </div>
        ) : error ? (
          <div className="notifications-empty">
            {error}
            <button onClick={loadNotifications}>Try Again</button>
          </div>
        ) : notifications.length === 0 && arenaNotifications.length === 0 ? (
          <div className="notifications-empty">
            <div className="empty-bell">🔔</div>
            <h3>You're all caught up!</h3>
            <p>Your new notifications will appear here.</p>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((item) => {
              const actor = item.actor_id
                ? profiles[item.actor_id]
                : null;

              return (
                <button
                  key={item.id}
                  className={`notification-item ${
                    item.is_read ? "read" : "unread"
                  }`}
                  onClick={() => openNotification(item)}
                >
                  <div className="notification-avatar">
                    {actor?.avatar_url ? (
                      <img src={actor.avatar_url} alt="" />
                    ) : (
                      <span>
                        {actor?.display_name?.charAt(0) || "T"}
                      </span>
                    )}
                    <small>{getIcon(item.type)}</small>
                  </div>

                  <div className="notification-content">
                    <p>
                      <strong>
                        {actor?.display_name ||
                          actor?.username ||
                          "THRONES User"}
                      </strong>{" "}
                      {item.message}
                    </p>

                    <span>{getTime(item.created_at)}</span>
                  </div>

                  {!item.is_read && (
                    <div className="unread-dot"></div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <BottomNavigation />
    </main>
  );
}