"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./settings.css";

// =====================================
// TYPES
// =====================================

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
    display_name?: string;
    avatar_url?: string;
  };
};

// =====================================
// DEFAULT SETTINGS
// =====================================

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

// =====================================
// MAIN COMPONENT
// =====================================

export default function ProfileSettings() {
  const router = useRouter();

  // ACCOUNT
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");

  // LOADING
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [blocking, setBlocking] = useState(false);

  // SETTINGS
  const [account, setAccount] =
    useState<AccountSettings>(defaultAccount);

  const [privacy, setPrivacy] =
    useState<PrivacySettings>(defaultPrivacy);

  const [notifications, setNotifications] =
    useState<NotificationSettings>(defaultNotifications);

  // BLOCKED USERS
  const [blockedUsers, setBlockedUsers] =
    useState<BlockedUser[]>([]);

  const [blockUserId, setBlockUserId] = useState("");

  // MESSAGE
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState<"success" | "error" | "">("");

  // =====================================
  // MESSAGE HELPER
  // =====================================

  function showMessage(
    text: string,
    type: "success" | "error" = "success"
  ) {
    setMessage(text);
    setMessageType(type);
  }

  // =====================================
  // LOAD ACCOUNT
  // =====================================

  useEffect(() => {
    loadAccount();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAccount() {
    setLoading(true);
    setMessage("");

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

      const results = await Promise.all([
        loadAccountSettings(user.id),
        loadPrivacySettings(user.id),
        loadNotificationSettings(user.id),
        loadBlockedUsers(user.id),
      ]);

      if (results.some((result) => result === false)) {
        showMessage(
          "Some settings could not be loaded. Please check database permissions.",
          "error"
        );
      }
    } catch (error) {
      console.error("Settings loading error:", error);

      showMessage(
        "Unable to load settings.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  // =====================================
  // LOAD ACCOUNT SETTINGS
  // =====================================

  async function loadAccountSettings(id: string) {
    const { data, error } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (error) {
      console.error("Account settings error:", error);
      return false;
    }

    if (data) {
      setAccount({
        language: data.language || "en",
        theme: data.theme || "midnight_royal",
        email_notifications:
          data.email_notifications ?? true,
        push_notifications:
          data.push_notifications ?? true,
        account_status: data.account_status || "active",
      });

      return true;
    }

    const { error: insertError } = await supabase
      .from("user_settings")
      .insert({
        user_id: id,
        ...defaultAccount,
      });

    if (insertError) {
      console.error("Account settings insert:", insertError);
      return false;
    }

    setAccount(defaultAccount);
    return true;
  }

  // =====================================
  // LOAD PRIVACY SETTINGS
  // =====================================

  async function loadPrivacySettings(id: string) {
    const { data, error } = await supabase
      .from("user_privacy_settings")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (error) {
      console.error("Privacy settings error:", error);
      return false;
    }

    if (data) {
      setPrivacy({
        is_private: data.is_private ?? false,
        allow_followers: data.allow_followers ?? true,
        allow_comments: data.allow_comments ?? true,
        allow_messages: data.allow_messages ?? true,
        show_activity_status:
          data.show_activity_status ?? true,
        show_liked_videos:
          data.show_liked_videos ?? true,
        show_saved_videos:
          data.show_saved_videos ?? false,
      });

      return true;
    }

    const { error: insertError } = await supabase
      .from("user_privacy_settings")
      .insert({
        user_id: id,
        ...defaultPrivacy,
      });

    if (insertError) {
      console.error("Privacy settings insert:", insertError);
      return false;
    }

    setPrivacy(defaultPrivacy);
    return true;
  }

  // =====================================
  // LOAD NOTIFICATION SETTINGS
  // =====================================

  async function loadNotificationSettings(id: string) {
    const { data, error } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (error) {
      console.error("Notification settings error:", error);
      return false;
    }

    if (data) {
      setNotifications({
        likes_notifications:
          data.likes_notifications ?? true,
        comments_notifications:
          data.comments_notifications ?? true,
        replies_notifications:
          data.replies_notifications ?? true,
        followers_notifications:
          data.followers_notifications ?? true,
        mentions_notifications:
          data.mentions_notifications ?? true,
        system_notifications:
          data.system_notifications ?? true,
      });

      return true;
    }

    const { error: insertError } = await supabase
      .from("notification_preferences")
      .insert({
        user_id: id,
        ...defaultNotifications,
      });

    if (insertError) {
      console.error(
        "Notification settings insert:",
        insertError
      );

      return false;
    }

    setNotifications(defaultNotifications);
    return true;
  }

  // =====================================
  // LOAD BLOCKED USERS
  // =====================================

  async function loadBlockedUsers(id: string) {
    const { data, error } = await supabase
      .from("user_blocks")
      .select("id, blocked_user_id")
      .eq("blocker_id", id);

    if (error) {
      console.error("Blocked users error:", error);
      return false;
    }

    const rows = data || [];

    if (rows.length === 0) {
      setBlockedUsers([]);
      return true;
    }

    const blockedIds = rows.map(
      (item) => item.blocked_user_id
    );

    const {
      data: profiles,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .in("id", blockedIds);

    if (profileError) {
      console.error(
        "Blocked profiles error:",
        profileError
      );
    }

    const result: BlockedUser[] = rows.map
    const result: BlockedUser[] = rows.map((item) => ({
      ...item,
      profile: profiles?.find(
        (profile) => profile.id === item.blocked_user_id
      ),
    }));

    setBlockedUsers(result);
    return true;
  }

  // =====================================
  // PART 2 CONTINUES
  // =====================================
  // =====================================
  // SAVE ALL SETTINGS
  // =====================================

  async function saveSettings() {
    if (!userId || saving) return;

    setSaving(true);
    setMessage("");

    try {
      const results = await Promise.all([
        supabase
          .from("user_settings")
          .upsert(
            {
              user_id: userId,
              ...account,
            },
            { onConflict: "user_id" }
          ),

        supabase
          .from("user_privacy_settings")
          .upsert(
            {
              user_id: userId,
              ...privacy,
            },
            { onConflict: "user_id" }
          ),

        supabase
          .from("notification_preferences")
          .upsert(
            {
              user_id: userId,
              ...notifications,
            },
            { onConflict: "user_id" }
          ),
      ]);

      const failed = results.find(
        (result) => result.error
      );

      if (failed?.error) {
        throw failed.error;
      }

      showMessage(
        "All settings saved successfully!",
        "success"
      );

    } catch (error) {
      console.error("Save settings error:", error);

      showMessage(
        error instanceof Error
          ? error.message
          : "Settings save failed.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // BLOCK USER
  // =====================================

  async function blockUser() {
    if (!userId || !blockUserId.trim() || blocking) {
      return;
    }

    const targetId = blockUserId.trim();

    if (targetId === userId) {
      showMessage(
        "You cannot block yourself.",
        "error"
      );
      return;
    }

    setBlocking(true);
    setMessage("");

    try {
      const { data: existing, error: checkError } =
        await supabase
          .from("user_blocks")
          .select("id")
          .eq("blocker_id", userId)
          .eq("blocked_user_id", targetId)
          .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        showMessage(
          "This user is already blocked.",
          "error"
        );
        return;
      }

      const { error } = await supabase
        .from("user_blocks")
        .insert({
          blocker_id: userId,
          blocked_user_id: targetId,
        });

      if (error) throw error;

      setBlockUserId("");

      await loadBlockedUsers(userId);

      showMessage(
        "User blocked successfully.",
        "success"
      );

    } catch (error) {
      console.error("Block user error:", error);

      showMessage(
        error instanceof Error
          ? error.message
          : "Unable to block user.",
        "error"
      );
    } finally {
      setBlocking(false);
    }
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

    try {
      const { error } = await supabase
        .from("user_blocks")
        .delete()
        .eq("blocker_id", userId)
        .eq("blocked_user_id", blockedId);

      if (error) throw error;

      await loadBlockedUsers(userId);

      showMessage(
        "User unblocked successfully.",
        "success"
      );

    } catch (error) {
      console.error("Unblock user error:", error);

      showMessage(
        error instanceof Error
          ? error.message
          : "Unable to unblock user.",
        "error"
      );
    }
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

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      router.replace("/login");
      router.refresh();

    } catch (error) {
      console.error("Logout error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Logout failed."
      );

      setLoggingOut(false);
    }
  }

  // =====================================
  // REUSABLE TOGGLE
  // =====================================

  function PrivacyToggle({
    title,
    description,
    checked,
    onChange,
  }: {
    title: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }) {
    return (
      <label className="th-settings-toggle">
        <div>
          <strong>{title}</strong>
          <span>{description}</span>
        </div>

        <input
          type="checkbox"
          checked={checked}
          onChange={(event) =>
            onChange(event.target.checked)
          }
        />
      </label>
    );
  }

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
  // MAIN UI
  // =====================================

  return (
    <main className="th-settings-page">

      {/* HEADER */}

      <header className="th-settings-header">

        <Link
          href="/profile"
          className="th-settings-back"
        >
          ←
        </Link>

        <div>
          <h1>Settings</h1>
          <p>Manage your THRONES account</p>
        </div>

      </header>

      {/* ACCOUNT SETTINGS */}

      <section className="th-settings-section">

        <h2>ACCOUNT SETTINGS</h2>

        <Link
          href="/profile/edit"
          className="th-settings-item"
        >
          <div className="th-settings-icon">✎</div>

          <div>
            <strong>Edit Profile</strong>
            <span>
              Change name, username, bio and photo
            </span>
          </div>

          <b>›</b>
        </Link>

        <div className="th-settings-item">
          <div className="th-settings-icon">✉</div>

          <div>
            <strong>Email Address</strong>
            <span>{email || "No email available"}</span>
          </div>
        </div>

        <div className="th-settings-item">
          <div className="th-settings-icon">◉</div>

          <div>
            <strong>Account ID</strong>
            <span className="th-account-id">
              {userId}
            </span>
          </div>
        </div>

        {/* LANGUAGE */}

        <div className="th-settings-control">
          <label htmlFor="th-language">
            Language
          </label>

          <select
            id="th-language"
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

        {/* APPEARANCE */}

        <div className="th-settings-control">
          <label htmlFor="th-theme">
            Appearance
          </label>

          <select
            id="th-theme"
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

      {/* PRIVACY SETTINGS */}

      <section className="th-settings-section">

        <h2>PRIVACY & SECURITY</h2>

        <PrivacyToggle
          title="Private Profile"
          description="Only approved followers can view private content."
          checked={privacy.is_private}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              is_private: value,
            })
          }
        />

        <PrivacyToggle
          title="Allow Followers"
          description="Allow users to follow your profile."
          checked={privacy.allow_followers}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              allow_followers: value,
            })
          }
        />

        <PrivacyToggle
          title="Allow Comments"
          description="Allow comments on your content."
          checked={privacy.allow_comments}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              allow_comments: value,
            })
          }
        />

        <PrivacyToggle
          title="Allow Messages"
          description="Allow other users to message you."
          checked={privacy.allow_messages}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              allow_messages: value,
            })
          }
        />

        <PrivacyToggle
          title="Activity Status"
          description="Show your activity status."
          checked={privacy.show_activity_status}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              show_activity_status: value,
            })
          }
        />

        <PrivacyToggle
          title="Show Liked Videos"
          description="Allow others to see liked videos."
          checked={privacy.show_liked_videos}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              show_liked_videos: value,
            })
          }
        />

        <PrivacyToggle
          title="Show Saved Videos"
          description="Allow others to see saved videos."
          checked={privacy.show_saved_videos}
          onChange={(value) =>
            setPrivacy({
              ...privacy,
              show_saved_videos: value,
            })
          }
        />

      </section>

  // =====================================
  // PART 3 CONTINUES
  // =====================================
      {/* NOTIFICATION SETTINGS */}

      <section className="th-settings-section">

        <h2>NOTIFICATION PREFERENCES</h2>

        <PrivacyToggle
          title="Likes Notifications"
          description="Get notified when someone likes your content."
          checked={notifications.likes_notifications}
          onChange={(value) =>
            setNotifications({
              ...notifications,
              likes_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="Comments Notifications"
          description="Get notified about new comments."
          checked={notifications.comments_notifications}
          onChange={(value) =>
            setNotifications({
              ...notifications,
              comments_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="Replies Notifications"
          description="Get notified when someone replies to you."
          checked={notifications.replies_notifications}
          onChange={(value) =>
            setNotifications({
              ...notifications,
              replies_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="New Followers"
          description="Get notified about new followers and requests."
          checked={notifications.followers_notifications}
          onChange={(value) =>
            setNotifications({
              ...notifications,
              followers_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="Mentions"
          description="Get notified when someone mentions you."
          checked={notifications.mentions_notifications}
          onChange={(value) =>
            setNotifications({
              ...notifications,
              mentions_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="System Notifications"
          description="Important THRONES account updates."
          checked={notifications.system_notifications}
          onChange={(value) =>
            setNotifications({
              ...notifications,
              system_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="Email Notifications"
          description="Receive account-related emails."
          checked={account.email_notifications}
          onChange={(value) =>
            setAccount({
              ...account,
              email_notifications: value,
            })
          }
        />

        <PrivacyToggle
          title="Push Notifications"
          description="Receive browser or device notifications."
          checked={account.push_notifications}
          onChange={(value) =>
            setAccount({
              ...account,
              push_notifications: value,
            })
          }
        />

      </section>

      {/* BLOCKED USERS */}

      <section className="th-settings-section">

        <h2>BLOCKED USERS</h2>

        <p className="th-settings-empty">
          Enter the account ID of the user you want to block.
        </p>

        <div className="th-block-user-form">

          <input
            type="text"
            value={blockUserId}
            onChange={(event) =>
              setBlockUserId(event.target.value)
            }
            placeholder="Enter user ID"
          />

          <button
            type="button"
            onClick={blockUser}
            disabled={
              !blockUserId.trim() || blocking
            }
          >
            {blocking ? "Blocking..." : "Block User"}
          </button>

        </div>

        {blockedUsers.length === 0 ? (

          <p className="th-settings-empty">
            No blocked users yet.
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
                      alt="User avatar"
                    />

                  ) : (

                    <span className="th-blocked-avatar">
                      U
                    </span>

                  )}

                  <div>

                    <strong>
                      {blocked.profile?.display_name ||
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

      {/* STATUS MESSAGE */}

      {message && (

        <div
          className="th-settings-message"
          role="status"
          style={{
            color:
              messageType === "error"
                ? "#FF6565"
                : "#63E6BE",
            borderColor:
              messageType === "error"
                ? "rgba(255,101,101,0.35)"
                : "rgba(99,230,190,0.25)",
          }}
        >
          {message}
        </div>

      )}

      {/* SAVE SETTINGS */}

      <button
        type="button"
        className="th-save-settings-btn"
        onClick={saveSettings}
        disabled={saving}
      >
        {saving
          ? "Saving Settings..."
          : "Save All Settings"}
      </button>

      {/* MORE */}

      <section className="th-settings-section">

        <h2>MORE</h2>

        <Link
          href="/"
          className="th-settings-item"
        >
          <div className="th-settings-icon">
            ⌂
          </div>

          <div>
            <strong>Back to Home</strong>
            <span>Return to THRONES homepage.</span>
          </div>

          <b>›</b>
        </Link>

        <Link
          href="/profile"
          className="th-settings-item"
        >
          <div className="th-settings-icon">
            ◉
          </div>

          <div>
            <strong>My Profile</strong>
            <span>View your creator profile.</span>
          </div>

          <b>›</b>
        </Link>

      </section>

      {/* LOGOUT */}

      <button
        type="button"
        className="th-logout-btn"
        onClick={logout}
        disabled={loggingOut}
      >
        {loggingOut
          ? "Logging Out..."
          : "Logout"}
      </button>

      {/* FOOTER */}

      <p className="th-settings-version">
        THRONES · BEYOND ENTERTAINMENT
      </p>

    </main>
  );
}