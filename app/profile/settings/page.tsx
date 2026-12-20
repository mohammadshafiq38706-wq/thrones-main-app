"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./settings.css";

type AccountSettings = {
  language: string;
  theme: string;
  email_notifications: boolean;
  push_notifications: boolean;
  account_status: string;
};

type PrivacySettings = {
  is_private: boolean;
  allow_followers: boolean;
  allow_comments: boolean;
  allow_messages: boolean;
  show_activity_status: boolean;
  show_liked_videos: boolean;
  show_saved_videos: boolean;
};

type NotificationSettings = {
  likes_notifications: boolean;
  comments_notifications: boolean;
  replies_notifications: boolean;
  followers_notifications: boolean;
  mentions_notifications: boolean;
  system_notifications: boolean;
};

type BlockedUser = {
  id: string;
  blocked_user_id: string;
  profile?: {
    username?: string;
    full_name?: string;
    avatar_url?: string;
  };
};

const defaultAccount: AccountSettings = {
  language: "en",
  theme: "midnight_royal",
  email_notifications: true,
  push_notifications: true,
  account_status: "active",
};

const defaultPrivacy: PrivacySettings = {
  is_private: false,
  allow_followers: true,
  allow_comments: true,
  allow_messages: true,
  show_activity_status: true,
  show_liked_videos: true,
  show_saved_videos: false,
};

const defaultNotifications: NotificationSettings = {
  likes_notifications: true,
  comments_notifications: true,
  replies_notifications: true,
  followers_notifications: true,
  mentions_notifications: true,
  system_notifications: true,
};

export default function ProfileSettings() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [account, setAccount] =
    useState<AccountSettings>(defaultAccount);

  const [privacy, setPrivacy] =
    useState<PrivacySettings>(defaultPrivacy);

  const [notifications, setNotifications] =
    useState<NotificationSettings>(defaultNotifications);

  const [blockedUsers, setBlockedUsers] =
    useState<BlockedUser[]>([]);

  const [blockUserId, setBlockUserId] = useState("");

  const [message, setMessage] = useState("");

  // =====================================
  // LOAD ACCOUNT
  // =====================================

  useEffect(() => {
    loadAccount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAccount() {
    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email || "");
      setUserId(user.id);

      await Promise.all([
        loadAccountSettings(user.id),
        loadPrivacySettings(user.id),
        loadNotificationSettings(user.id),
        loadBlockedUsers(user.id),
      ]);

    } catch (error) {
      console.error("Settings loading error:", error);
      setMessage("Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }

  // =====================================
  // ACCOUNT SETTINGS
  // =====================================

  async function loadAccountSettings(id: string) {
    const { data, error } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      return;
    }

    if (data) {
      setAccount({
        language: data.language || "en",
        theme: data.theme || "midnight_royal",
        email_notifications: data.email_notifications ?? true,
        push_notifications: data.push_notifications ?? true,
        account_status: data.account_status || "active",
      });
    } else {
      const { error: insertError } = await supabase
        .from("user_settings")
        .insert({
          user_id: id,
          ...defaultAccount,
        });

      if (insertError) console.error(insertError);
    }
  }

  // =====================================
  // PRIVACY SETTINGS
  // =====================================

  async function loadPrivacySettings(id: string) {
    const { data, error } = await supabase
      .from("user_privacy_settings")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      return;
    }

    if (data) {
      setPrivacy({
        is_private: data.is_private ?? false,
        allow_followers: data.allow_followers ?? true,
        allow_comments: data.allow_comments ?? true,
        allow_messages: data.allow_messages ?? true,
        show_activity_status: data.show_activity_status ?? true,
        show_liked_videos: data.show_liked_videos ?? true,
        show_saved_videos: data.show_saved_videos ?? false,
      });
    } else {
      const { error: insertError } = await supabase
        .from("user_privacy_settings")
        .insert({
          user_id: id,
          ...defaultPrivacy,
        });

      if (insertError) console.error(insertError);
    }
  }

  // =====================================
  // NOTIFICATION SETTINGS
  // =====================================

  async function loadNotificationSettings(id: string) {
    const { data, error } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      return;
    }

    if (data) {
      setNotifications({
        likes_notifications: data.likes_notifications ?? true,
        comments_notifications: data.comments_notifications ?? true,
        replies_notifications: data.replies_notifications ?? true,
        followers_notifications: data.followers_notifications ?? true,
        mentions_notifications: data.mentions_notifications ?? true,
        system_notifications: data.system_notifications ?? true,
      });
    } else {
      const { error: insertError } = await supabase
        .from("notification_preferences")
        .insert({
          user_id: id,
          ...defaultNotifications,
        });

      if (insertError) console.error(insertError);
    }
  }

  // =====================================
  // BLOCKED USERS
  // =====================================

  async function loadBlockedUsers(id: string) {
    const { data, error } = await supabase
      .from("user_blocks")
      .select("id, blocked_user_id")
      .eq("blocker_id", id);

    if (error) {
      console.error(error);
      return;
    }

    const rows = data || [];

    if (rows.length === 0) {
      setBlockedUsers([]);
      return;
    }

    const blockedIds = rows.map(
      (item) => item.blocked_user_id
    );

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username, full_name, avatar_url")
      .in("id", blockedIds);

    const result: BlockedUser[] = rows.map((item) => ({
      ...item,
      profile: profiles?.find(
        (profile) => profile.id === item.blocked_user_id
      ),
    }));

    setBlockedUsers(result);
  }

  // =====================================
  // SAVE ALL SETTINGS
  // =====================================

  async function saveSettings() {
    if (!userId) return;

    setSaving(true);
    setMessage("");

    try {
      const results = await Promise.all([
        supabase
          .from("user_settings")
          .upsert({
            user_id: userId,
            ...account,
          }, { onConflict: "user_id" }),

        supabase
          .from("user_privacy_settings")
          .upsert({
            user_id: userId,
            ...privacy,
          }, { onConflict: "user_id" }),

        supabase
          .from("notification_preferences")
          .upsert({
            user_id: userId,
            ...notifications,
          }, { onConflict: "user_id" }),
      ]);

      const failed = results.find((result) => result.error);

      if (failed?.error) {
        throw failed.error;
      }

      setMessage("Settings saved successfully.");

    } catch (error) {
      console.error("Save settings error:", error);
      setMessage("Settings save failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // BLOCK USER
  // =====================================

  async function blockUser() {
    if (!userId || !blockUserId.trim()) return;

    const targetId = blockUserId.trim();

    if (targetId === userId) {
      setMessage("You cannot block yourself.");
      return;
    }

    const { error } = await supabase
      .from("user_blocks")
      .insert({
        blocker_id: userId,
        blocked_user_id: targetId,
      });

    if (error) {
      setMessage(error.message);
      return;
    }

    setBlockUserId("");
    setMessage("User blocked successfully.");

    await loadBlockedUsers(userId);
  }

  // =====================================
  // UNBLOCK USER
  // =====================================

  async function unblockUser(blockedId: string) {
    if (!userId) return;

    const confirmed = window.confirm(
      "Are you sure you want to unblock this user?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", userId)
      .eq("blocked_user_id", blockedId);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("User unblocked successfully.");

    await loadBlockedUsers(userId);
  }

  // =====================================
  // LOGOUT
  // =====================================

  async function logout() {
    const confirmed = window.confirm(
      "Are you sure you want to logout?"
    );

    if (!confirmed) return;

    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
  }

  // PART 2 CONTINUES BELOW
  // =====================================
  // LOADING SCREEN
  // =====================================

  if (loading) {
    return (
      <main className="th-settings-loading">
        Loading THRONES Settings...
      </main>
    );
  }

  // =====================================
  // MAIN SETTINGS UI
  // =====================================

  return (
    <main className="th-settings-page">

      {/* HEADER */}

      <header className="th-settings-header">

        <Link href="/profile" className="th-settings-back">
          ←
        </Link>

        <div>
          <h1>Settings</h1>
          <p>Manage your THRONES account</p>
        </div>

      </header>

      {/* ACCOUNT */}

      <section className="th-settings-section">

        <h2>ACCOUNT SETTINGS</h2>

        <Link
          href="/profile/edit"
          className="th-settings-item"
        >
          <div className="th-settings-icon">✎</div>

          <div>
            <strong>Edit Profile</strong>
            <span>Change name, username, bio and photo</span>
          </div>

          <b>›</b>
        </Link>

        <div className="th-settings-item">
          <div className="th-settings-icon">✉</div>

          <div>
            <strong>Email Address</strong>
            <span>{email}</span>
          </div>
        </div>

        <div className="th-settings-item">
          <div className="th-settings-icon">◉</div>

          <div>
            <strong>Account ID</strong>
            <span className="th-account-id">{userId}</span>
          </div>
        </div>

        {/* LANGUAGE */}

        <div className="th-settings-control">
          <label>Language</label>

          <select
            value={account.language}
            onChange={(event) =>
              setAccount({
                ...account,
                language: event.target.value,
              })
            }
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>

        {/* THEME */}

        <div className="th-settings-control">
          <label>Appearance</label>

          <select
            value={account.theme}
            onChange={(event) =>
              setAccount({
                ...account,
                theme: event.target.value,
              })
            }
          >
            <option value="midnight_royal">
              Midnight Royal
            </option>

            <option value="dark">
              Dark
            </option>

            <option value="light">
              Light
            </option>
          </select>
        </div>

      </section>

      {/* PRIVACY */}

      <section className="th-settings-section">

        <h2>PRIVACY & SECURITY</h2>

        <label className="th-settings-toggle">
          <div>
            <strong>Private Profile</strong>
            <span>Only approved followers can view private content.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.is_private}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                is_private: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Allow Followers</strong>
            <span>Allow users to follow your profile.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.allow_followers}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                allow_followers: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Allow Comments</strong>
            <span>Allow comments on your content.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.allow_comments}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                allow_comments: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Allow Messages</strong>
            <span>Allow other users to message you.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.allow_messages}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                allow_messages: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Activity Status</strong>
            <span>Show your activity status.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.show_activity_status}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                show_activity_status: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Show Liked Videos</strong>
            <span>Allow others to see liked videos.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.show_liked_videos}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                show_liked_videos: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Show Saved Videos</strong>
            <span>Allow others to see saved videos.</span>
          </div>

          <input
            type="checkbox"
            checked={privacy.show_saved_videos}
            onChange={(event) =>
              setPrivacy({
                ...privacy,
                show_saved_videos: event.target.checked,
              })
            }
          />
        </label>

      </section>

      {/* NOTIFICATIONS */}

      <section className="th-settings-section">

        <h2>NOTIFICATION PREFERENCES</h2>

        {(
          [
            ["likes_notifications", "Likes Notifications"],
            ["comments_notifications", "Comments Notifications"],
            ["replies_notifications", "Replies Notifications"],
            ["followers_notifications", "New Followers"],
            ["mentions_notifications", "Mentions"],
            ["system_notifications", "System Notifications"],
          ] as const
        ).map(([key, title]) => (

          <label
            className="th-settings-toggle"
            key={key}
          >
            <div>
              <strong>{title}</strong>
            </div>

            <input
              type="checkbox"
              checked={notifications[key]}
              onChange={(event) =>
                setNotifications({
                  ...notifications,
                  [key]: event.target.checked,
                })
              }
            />

          </label>

        ))}

        <label className="th-settings-toggle">
          <div>
            <strong>Email Notifications</strong>
            <span>Receive account emails.</span>
          </div>

          <input
            type="checkbox"
            checked={account.email_notifications}
            onChange={(event) =>
              setAccount({
                ...account,
                email_notifications: event.target.checked,
              })
            }
          />
        </label>

        <label className="th-settings-toggle">
          <div>
            <strong>Push Notifications</strong>
            <span>Receive browser or device notifications.</span>
          </div>

          <input
            type="checkbox"
            checked={account.push_notifications}
            onChange={(event) =>
              setAccount({
                ...account,
                push_notifications: event.target.checked,
              })
            }
          />
        </label>

      </section>

      {/* BLOCKED USERS */}

      <section className="th-settings-section">

        <h2>BLOCKED USERS</h2>

        <div className="th-block-user-form">

          <input
            type="text"
            value={blockUserId}
            onChange={(event) =>
              setBlockUserId(event.target.value)
            }
            placeholder="Enter user ID to block"
          />

          <button
            type="button"
            onClick={blockUser}
            disabled={!blockUserId.trim()}
          >
            Block
          </button>

        </div>

        {blockedUsers.length === 0 ? (
          <p className="th-settings-empty">
            No blocked users.
          </p>
        ) : (

          <div className="th-blocked-users-list">

            {blockedUsers.map((blocked) => (

              <div
                className="th-blocked-user"
                key={blocked.id}
              >

                <div className="th-blocked-user-info">

                  {blocked.profile?.avatar_url ? (
                    <img
                      src={blocked.profile.avatar_url}
                      alt="User"
                    />
                  ) : (
                    <span className="th-blocked-avatar">
                      U
                    </span>
                  )}

                  <div>
                    <strong>
                      {blocked.profile?.full_name ||
                        blocked.profile?.username ||
                        "THRONES User"}
                    </strong>

                    <span>
                      @{blocked.profile?.username || "user"}
                    </span>
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    unblockUser(blocked.blocked_user_id)
                  }
                >
                  Unblock
                </button>

              </div>

            ))}

          </div>

        )}

      </section>

      {/* SAVE SETTINGS */}

      {message && (
        <p className="th-settings-message">
          {message}
        </p>
      )}

      <button
        type="button"
        className="th-save-settings-btn"
        onClick={saveSettings}
        disabled={saving}
      >
        {saving ? "Saving..." : "Save All Settings"}
      </button>

      {/* MORE */}

      <section className="th-settings-section">

        <h2>MORE</h2>

        <Link href="/" className="th-settings-item">
          <div className="th-settings-icon">⌂</div>

          <div>
            <strong>Back to Home</strong>
            <span>Return to THRONES</span>
          </div>

          <b>›</b>
        </Link>

      </section>

      {/* LOGOUT */}

      <button
        className="th-logout-btn"
        onClick={logout}
        disabled={loggingOut}
      >
        {loggingOut ? "Logging Out..." : "Logout"}
      </button>

      <p className="th-settings-version">
        THRONES · BEYOND ENTERTAINMENT.
      </p>

    </main>
  );
}