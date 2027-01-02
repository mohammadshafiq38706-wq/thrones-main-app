"use client";

import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";

import BottomNavigation from "../../components/BottomNavigation";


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
    username?: string | null;
    display_name?: string | null;
    avatar_url?: string | null;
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
// TOGGLE LIST CONFIG
// =====================================

const privacyItems: {
  key: keyof PrivacySettings;
  title: string;
  description: string;
  disabled?: boolean;
}[] = [
  {
    key: "is_private",
    title: "Private Profile",
    description: "Only approved followers can view private content.",
  },
  {
    key: "allow_followers",
    title: "Allow Followers",
    description: "Allow users to follow your profile.",
  },
  {
    key: "allow_comments",
    title: "Allow Comments",
    description: "Allow comments on your content.",
  },
  {
    key: "allow_messages",
    title: "Allow Messages",
    description: "Available when Messages launches.",
    disabled: true,
  },
  {
    key: "show_activity_status",
    title: "Activity Status",
    description: "Show your activity status.",
  },
  {
    key: "show_liked_videos",
    title: "Show Liked Videos",
    description: "Allow others to see liked videos.",
  },
  {
    key: "show_saved_videos",
    title: "Show Saved Videos",
    description: "Allow others to see saved videos.",
  },
];

const notificationItems: {
  key: keyof NotificationSettings;
  title: string;
  description: string;
}[] = [
  {
    key: "likes_notifications",
    title: "Likes Notifications",
    description: "Get notified when someone likes your content.",
  },
  {
    key: "comments_notifications",
    title: "Comments",
    description: "Get notified when someone comments on your video.",
  },
  {
    key: "replies_notifications",
    title: "Replies",
    description: "Get notified when someone replies to your comment.",
  },
  {
    key: "followers_notifications",
    title: "New Followers",
    description: "Get notified when someone follows you.",
  },
  {
    key: "mentions_notifications",
    title: "Mentions",
    description: "Get notified when someone mentions you.",
  },
  {
    key: "system_notifications",
    title: "System Notifications",
    description: "Important updates and announcements from THRONES.",
  },
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// =====================================
// REUSABLE TOGGLE (component ke bahar)
// =====================================

function SettingToggle({
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label
      className={`th-settings-toggle${disabled ? " disabled" : ""}`}
    >
      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>

      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function ProfileSettings() {
  const router = useRouter();

  // ACCOUNT
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [sessionExpiry, setSessionExpiry] = useState<number | null>(null);
  const [authProvider, setAuthProvider] = useState("email");
  const [lastSignIn, setLastSignIn] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [motionPreference, setMotionPreference] = useState<"standard" | "enhanced" | "reduced">("standard");
  const [updatingPassword, setUpdatingPassword] = useState(false);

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

  const [blockInput, setBlockInput] = useState("");

  // MESSAGE
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState<"success" | "error" | "">("");

  // =====================================
  // HELPERS
  // =====================================

  function showMessage(
    text: string,
    type: "success" | "error" = "success"
  ) {
    setMessage(text);
    setMessageType(type);
  }

  function setPrivacyField<K extends keyof PrivacySettings>(
    key: K,
    value: PrivacySettings[K]
  ) {
    setPrivacy((previous) => ({ ...previous, [key]: value }));
  }

  function setNotificationField<K extends keyof NotificationSettings>(
    key: K,
    value: NotificationSettings[K]
  ) {
    setNotifications((previous) => ({ ...previous, [key]: value }));
  }

  // =====================================
  // LOAD ACCOUNT
  // =====================================

  useEffect(() => {
    loadAccount();
    const savedMotion = window.localStorage.getItem("thrones-motion-preference");
    if (savedMotion === "enhanced" || savedMotion === "reduced" || savedMotion === "standard") setMotionPreference(savedMotion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyMotionPreference(value: "standard" | "enhanced" | "reduced") {
    setMotionPreference(value);
    window.localStorage.setItem("thrones-motion-preference", value);
    document.documentElement.dataset.motion = value;
  }

  function applyThemePreference(value: string) {
    setAccount((previous) => ({ ...previous, theme: value }));
    window.dispatchEvent(new CustomEvent("thrones:preferences", { detail: { theme: value } }));
  }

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
      setNewEmail(user.email || "");
      setUserId(user.id);
      setAuthProvider(String(user.app_metadata?.provider || "email"));
      setLastSignIn(user.last_sign_in_at || "");
      const { data: sessionData } = await supabase.auth.getSession();
      setSessionExpiry(sessionData.session?.expires_at || null);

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
      showMessage("Unable to load settings.", "error");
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
        email_notifications: data.email_notifications ?? true,
        push_notifications: data.push_notifications ?? true,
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
        show_activity_status: data.show_activity_status ?? true,
        show_liked_videos: data.show_liked_videos ?? true,
        show_saved_videos: data.show_saved_videos ?? false,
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
        likes_notifications: data.likes_notifications ?? true,
        comments_notifications: data.comments_notifications ?? true,
        replies_notifications: data.replies_notifications ?? true,
        followers_notifications: data.followers_notifications ?? true,
        mentions_notifications: data.mentions_notifications ?? true,
        system_notifications: data.system_notifications ?? true,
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
      console.error("Notification settings insert:", insertError);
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

    const blockedIds = rows.map((item) => item.blocked_user_id);

    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .in("id", blockedIds);

    if (profileError) {
      console.error("Blocked profiles error:", profileError);
    }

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
  // SAVE ALL SETTINGS
  // account_status yahan se nahi bheja jata (security)
  // =====================================

  async function saveSettings() {
    if (!userId || saving) return;

    setSaving(true);
    setMessage("");

    try {
      const results = await Promise.all([
        supabase.from("user_settings").upsert(
          {
            user_id: userId,
            language: account.language,
            theme: account.theme,
            email_notifications: account.email_notifications,
            push_notifications: account.push_notifications,
          },
          { onConflict: "user_id" }
        ),

        supabase.from("user_privacy_settings").upsert(
          {
            user_id: userId,
            ...privacy,
          },
          { onConflict: "user_id" }
        ),

        supabase.from("notification_preferences").upsert(
          {
            user_id: userId,
            ...notifications,
          },
          { onConflict: "user_id" }
        ),
      ]);

      const failed = results.find((result) => result.error);

      if (failed?.error) {
        throw failed.error;
      }

      showMessage("All settings saved successfully!", "success");
    } catch (error) {
      console.error("Save settings error:", error);

      showMessage(
        error instanceof Error ? error.message : "Settings save failed.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeEmail() {
    const next = newEmail.trim().toLowerCase();
    if (!next || next === email.toLowerCase()) { showMessage("Enter a different email address.", "error"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) { showMessage("Enter a valid email address.", "error"); return; }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: next });
      if (error) throw error;
      showMessage("Confirmation link sent to your new email. Confirm it to finish changing your address.", "success");
    } catch (error) { showMessage(error instanceof Error ? error.message : "Could not update email.", "error"); }
    finally { setSaving(false); }
  }

  async function updatePassword() {
    if (newPassword.length < 8) { showMessage("Use at least 8 characters for your password.", "error"); return; }
    if (newPassword !== confirmPassword) { showMessage("Passwords do not match.", "error"); return; }
    if (authProvider !== "google" && !currentPassword) { showMessage("Enter your current password to verify this change.", "error"); return; }
    if (currentPassword && currentPassword === newPassword) { showMessage("Your new password must be different from the current password.", "error"); return; }
    setUpdatingPassword(true);
    try {
      if (authProvider !== "google") {
        const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
        if (verifyError) throw new Error("Current password is incorrect. Please try again.");
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      showMessage("Password updated successfully.", "success");
    } catch (error) { showMessage(error instanceof Error ? error.message : "Could not update password.", "error"); }
    finally { setUpdatingPassword(false); }
  }

  // =====================================
  // FIND USER (username ya user ID se)
  // =====================================

  async function resolveUserId(input: string): Promise<string | null> {
    const value = input.trim().replace(/^@/, "");

    if (!value) return null;

    if (UUID_PATTERN.test(value)) return value;

    const escaped = value.replace(/[%_\\]/g, "\\$&");

    const { data, error } = await supabase
      .from("profiles")
      .select("id")
      .ilike("username", escaped)
      .maybeSingle();

    if (error) throw error;

    return data?.id || null;
  }

  // =====================================
  // BLOCK USER
  // =====================================

  async function blockUser() {
    if (!userId || !blockInput.trim() || blocking) {
      return;
    }

    setBlocking(true);
    setMessage("");

    try {
      const targetId = await resolveUserId(blockInput);

      if (!targetId) {
        showMessage("User not found.", "error");
        return;
      }

      if (targetId === userId) {
        showMessage("You cannot block yourself.", "error");
        return;
      }

      const { data: existing, error: checkError } = await supabase
        .from("user_blocks")
        .select("id")
        .eq("blocker_id", userId)
        .eq("blocked_user_id", targetId)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        showMessage("This user is already blocked.", "error");
        return;
      }

      const { error } = await supabase.from("user_blocks").insert({
        blocker_id: userId,
        blocked_user_id: targetId,
      });

      if (error) throw error;

      setBlockInput("");

      await loadBlockedUsers(userId);

      showMessage("User blocked successfully.", "success");
    } catch (error) {
      console.error("Block user error:", error);

      showMessage(
        error instanceof Error ? error.message : "Unable to block user.",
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

      showMessage("User unblocked successfully.", "success");
    } catch (error) {
      console.error("Unblock user error:", error);

      showMessage(
        error instanceof Error ? error.message : "Unable to unblock user.",
        "error"
      );
    }
  }

  // =====================================
  // LOGOUT (is device / saare devices)
  // =====================================

  async function logout(allDevices: boolean) {
    const confirmed = window.confirm(
      allDevices
        ? "Logout from all devices?"
        : "Are you sure you want to logout?"
    );

    if (!confirmed) return;

    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut(
        allDevices ? { scope: "global" } : undefined
      );

      if (error) throw error;

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);

      showMessage(
        error instanceof Error ? error.message : "Logout failed.",
        "error"
      );

      setLoggingOut(false);
    }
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
      <PageBuilderScreenContent screen="profile-settings" />
      {/* HEADER */}

      <header className="th-settings-header">
        <Link href="/profile" className="th-settings-back">
          ←
        </Link>

        <div className="th-settings-heading-copy">
          <span className="th-settings-eyebrow">YOUR ACCOUNT · YOUR CONTROL</span>
          <h1>Settings & privacy</h1>
          <p>Personalise your experience and protect your account.</p>
        </div>
      </header>

      <nav className="th-settings-quicknav" aria-label="Settings sections"><a href="#settings-account">Account</a><a href="#settings-privacy">Privacy</a><a href="#settings-notifications">Notifications</a><a href="#settings-security">Security</a></nav>

      {message && (
        <div className={`th-settings-message ${messageType}`}>
          {message}
        </div>
      )}

      {/* ACCOUNT SETTINGS */}

      <section className="th-settings-section" id="settings-account">
        <h2><span>01</span> ACCOUNT</h2>

        <Link href="/profile/edit" className="th-settings-item">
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
            <span>{email || "No email available"}</span>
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
          <label htmlFor="th-language">Language</label>

          <select
            id="th-language"
            value={account.language}
            onChange={(event) =>
              setAccount({ ...account, language: event.target.value })
            }
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>

        {/* APPEARANCE */}

        <div className="th-settings-control">
          <label htmlFor="th-theme">Appearance</label>

          <select
            id="th-theme"
            value={account.theme}
            onChange={(event) => applyThemePreference(event.target.value)}
          >
            <option value="midnight_royal">Midnight Royal</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>
        <div className="th-settings-control">
          <label htmlFor="th-motion">Motion & animations</label>
          <select id="th-motion" value={motionPreference} onChange={(event) => applyMotionPreference(event.target.value as "standard" | "enhanced" | "reduced")}>
            <option value="standard">Balanced</option>
            <option value="enhanced">Enhanced</option>
            <option value="reduced">Reduced motion</option>
          </select>
        </div>
        <p className="th-settings-motion-note">Choose smoother enhanced transitions or reduce movement for comfort and battery efficiency. Your choice is saved on this device.</p>
      </section>

      {/* PRIVACY SETTINGS */}

      <section className="th-settings-section" id="settings-privacy">
        <h2><span>02</span> PRIVACY & VISIBILITY</h2>

        {privacyItems.map((item) => (
          <SettingToggle
            key={item.key}
            title={item.title}
            description={item.description}
            checked={privacy[item.key]}
            disabled={item.disabled}
            onChange={(value) => setPrivacyField(item.key, value)}
          />
        ))}
      </section>

      {/* NOTIFICATION SETTINGS */}

      <section className="th-settings-section" id="settings-notifications">
        <h2><span>03</span> NOTIFICATIONS</h2>

        {notificationItems.map((item) => (
          <SettingToggle
            key={item.key}
            title={item.title}
            description={item.description}
            checked={notifications[item.key]}
            onChange={(value) =>
              setNotificationField(item.key, value)
            }
          />
        ))}
      </section>

      {/* BLOCKED USERS */}

      <section className="th-settings-section" id="settings-blocked">
        <h2><span>04</span> BLOCKED ACCOUNTS</h2>

        <div className="th-blocked-form">
          <input
            type="text"
            value={blockInput}
            onChange={(event) => setBlockInput(event.target.value)}
            placeholder="Username ya User ID"
            aria-label="Username or user ID to block"
          />

          <button
            type="button"
            onClick={blockUser}
            disabled={blocking || !blockInput.trim()}
          >
            {blocking ? "Blocking..." : "Block"}
          </button>
        </div>

        {blockedUsers.length === 0 ? (
          <p className="th-settings-empty">No blocked users.</p>
        ) : (
          <div className="th-blocked-list">
            {blockedUsers.map((item) => {
              const name =
                item.profile?.display_name ||
                item.profile?.username ||
                "THRONES User";

              return (
                <div className="th-blocked-row" key={item.id}>
                  <div className="th-blocked-avatar">
                    {item.profile?.avatar_url ? (
                      <img src={item.profile.avatar_url} alt={name} />
                    ) : (
                      <span>{name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>

                  <div className="th-blocked-info">
                    <strong>{name}</strong>
                    {item.profile?.username && (
                      <span>@{item.profile.username}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => unblockUser(item.blocked_user_id)}
                  >
                    Unblock
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECURITY */}

      <section className="th-settings-section" id="settings-security">
        <h2><span>05</span> LOGIN & SECURITY</h2>

        <div className="th-session-card"><div className="th-session-icon">⌁</div><div><strong>Current login session</strong><span>Signed in with {authProvider === "google" ? "Google" : "email and password"} · This device</span><small>{sessionExpiry ? `Session token expires ${new Date(sessionExpiry * 1000).toLocaleString()}` : "Session active"}</small></div><i>ACTIVE</i></div>
        {lastSignIn && <p className="th-security-note">Last successful sign-in: {new Date(lastSignIn).toLocaleString()}</p>}
        <div className="th-security-form"><h3>Change password</h3><p>Use at least 8 characters. Verify your current password before changing it.</p>{authProvider !== "google" && <input type="password" autoComplete="current-password" placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /> }<input type="password" autoComplete="new-password" placeholder="New password (minimum 8 characters)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8}/><input type="password" autoComplete="new-password" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={8}/><button type="button" className="th-settings-secondary" onClick={updatePassword} disabled={updatingPassword || newPassword.length < 8 || !confirmPassword || (authProvider !== "google" && !currentPassword)}>{updatingPassword ? "Updating…" : "Update password"}</button></div>
        <div className="th-security-form"><h3>Change email address</h3><p>We will send a confirmation link to your new email address.</p><input type="email" autoComplete="email" placeholder="New email address" value={newEmail} onChange={(e) => setNewEmail(e.target.value)}/><button type="button" className="th-settings-secondary" onClick={changeEmail} disabled={saving || !newEmail.trim() || newEmail.toLowerCase() === email.toLowerCase()}>Send confirmation</button></div>

        <button
          type="button"
          className="th-settings-secondary"
          onClick={() => logout(true)}
          disabled={loggingOut}
        >
          Logout From All Devices
        </button>

        <button
          type="button"
          className="th-settings-danger"
          onClick={() => logout(false)}
          disabled={loggingOut}
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </section>

      {/* SAVE BAR */}

      <div className="th-settings-savebar">
        <button
          type="button"
          className="th-settings-save"
          onClick={saveSettings}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
      <BottomNavigation />
    </main>
  );
}

