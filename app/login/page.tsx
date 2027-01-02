"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../lib/supabase";

type AuthMode = "login" | "signup" | "forgot";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes(String.fromCharCode(92))) return "/";
  if (Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  })) return "/";

  try {
    const destination = new URL(value, window.location.origin);
    if (destination.origin !== window.location.origin) return "/";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/";
  }
}

function LoginContent() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) window.location.replace(nextPath);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && session && event !== "PASSWORD_RECOVERY") {
        window.location.replace(nextPath);
      }
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [nextPath]);

  const showMessage = (text: string, error = false) => {
    setMessage(text);
    setIsError(error);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}` },
      });
      if (error) throw error;
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Google sign-in could not start. Please try again.", true);
      setLoading(false);
    }
  };

  const handleAuth = async () => {
    if (!email.trim()) {
      showMessage("Please enter your email address.", true);
      return;
    }
    if (mode !== "forgot" && password.length < 6) {
      showMessage("Password must be at least 6 characters.", true);
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (error) throw error;
        showMessage("If an account exists for this email, a password reset link has been sent. Please check your inbox and spam folder.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}` },
        });
        if (error) throw error;
        if (data.session) window.location.replace(nextPath);
        else showMessage("Account created. Please check your email for confirmation.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        window.location.replace(nextPath);
      }
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.", true);
    } finally {
      setLoading(false);
    }
  };

  const title = mode === "login" ? "Welcome Back" : mode === "signup" ? "Create Account" : "Reset Password";

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-logo">T</div>
        <h1>THRONES</h1>
        <p>CREATE YOUR WORLD.</p>
        <h2>{title}</h2>

        {mode !== "forgot" && (
          <>
            <button type="button" onClick={() => void handleGoogleSignIn()} disabled={loading} className="login-submit" style={{ marginBottom: 16, background: "#F4F7FF", color: "#090D18" }}>
              {loading ? "Connecting..." : "Continue with Google"}
            </button>
            <div style={{ textAlign: "center", color: "#98A5BC", fontSize: 12, margin: "0 0 16px" }}>OR CONTINUE WITH EMAIL</div>
          </>
        )}

        <form onSubmit={(event) => { event.preventDefault(); void handleAuth(); }}>
          <input type="email" placeholder="Email Address" aria-label="Email address" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          {mode !== "forgot" && (
            <input type="password" placeholder="Password (minimum 6 characters)" aria-label="Password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
          )}
          {mode === "login" && (
            <div style={{ textAlign: "right", margin: "-4px 0 16px" }}>
              <button type="button" onClick={() => { setMode("forgot"); setMessage(""); }} style={{ background: "none", border: 0, color: "#E7C77A", padding: 0, fontSize: 13 }}>Forgot password?</button>
            </div>
          )}
          <button className="login-submit" type="submit" disabled={loading || !email.trim() || (mode !== "forgot" && password.length < 6)}>
            {loading ? "Please wait..." : mode === "login" ? "LOGIN" : mode === "signup" ? "CREATE ACCOUNT" : "SEND RESET LINK"}
          </button>
        </form>

        {message && <div className="auth-message" role="status" style={isError ? { color: "#ff8b8b" } : undefined}>{message}</div>}
        <div className="login-switch">
          {mode === "forgot" ? "Remember your password?" : mode === "login" ? "Don't have an account?" : "Already have an account?"}
          <button type="button" onClick={() => { setMode(mode === "signup" || mode === "forgot" ? "login" : "signup"); setMessage(""); }}>
            {mode === "signup" || mode === "forgot" ? "Login" : "Sign Up"}
          </button>
        </div>
        <a href="/" className="back-home">← Back to Home</a>
      </div>
    </main>
  );
}


export default function LoginPage() {
  return (
    <Suspense fallback={<main className="login-page"><div className="login-card">Loading THRONES...</div></main>}>
      <LoginContent />
    </Suspense>
  );
}
