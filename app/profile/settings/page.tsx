"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./settings.css";

export default function ProfileSettings() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    loadAccount();
  }, []);

  async function loadAccount() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    setEmail(user.email || "");
    setUserId(user.id);
    setLoading(false);
  }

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

  if (loading) {
    return (
      <main className="th-settings-loading">
        Loading Settings...
      </main>
    );
  }

  return (
    <main className="th-settings-page">

      <header className="th-settings-header">
        <Link href="/profile" className="th-settings-back">
          ←
        </Link>

        <div>
          <h1>Settings</h1>
          <p>Manage your THRONES account</p>
        </div>
      </header>

      {/* Account */}
      <section className="th-settings-section">
        <h2>ACCOUNT</h2>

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
      </section>

      {/* Privacy */}
      <section className="th-settings-section">
        <h2>PRIVACY & SECURITY</h2>

        <div className="th-settings-item">
          <div className="th-settings-icon">◆</div>
          <div>
            <strong>Account Privacy</strong>
            <span>Your profile is currently public</span>
          </div>
          <span className="th-settings-status">PUBLIC</span>
        </div>

        <div className="th-settings-item">
          <div className="th-settings-icon">⬡</div>
          <div>
            <strong>Security</strong>
            <span>Account authentication managed by Supabase</span>
          </div>
        </div>
      </section>

      {/* Support */}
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

      {/* Logout */}
      <button
        className="th-logout-btn"
        onClick={logout}
        disabled={loggingOut}
      >
        {loggingOut ? "Logging Out..." : "Logout"}
      </button>

      <p className="th-settings-version">
        THRONES · CREATE YOUR WORLD.
      </p>

    </main>
  );
}