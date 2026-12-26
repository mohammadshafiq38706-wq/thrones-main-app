"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    const checkRecoverySession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) setMessage("This reset link is invalid or expired. Please request a new one.");
      else if (data.session) setReady(true);
      else setMessage("Open this page using the password reset link sent to your email. If the link expired, request a new one.");
      setLoading(false);
    };
    void checkRecoverySession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        setReady(true);
        setMessage("");
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage("Your password has been updated successfully. You can now log in.");
    setPassword("");
    setConfirmPassword("");
    setReady(false);
    await supabase.auth.signOut();
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-logo">T</div>
        <h1>THRONES</h1>
        <p>CREATE YOUR WORLD.</p>
        <h2>Set New Password</h2>
        {loading ? (
          <div className="auth-message">Verifying your reset link...</div>
        ) : ready ? (
          <form onSubmit={updatePassword}>
            <input type="password" placeholder="New password (minimum 8 characters)" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            <input type="password" placeholder="Confirm new password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            <button className="login-submit" type="submit" disabled={saving || password.length < 8 || !confirmPassword}>
              {saving ? "Updating..." : "UPDATE PASSWORD"}
            </button>
          </form>
        ) : null}
        {message && <div className="auth-message" role="status">{message}</div>}
        <a href="/login" className="back-home">← Back to Login</a>
      </div>
    </main>
  );
}
