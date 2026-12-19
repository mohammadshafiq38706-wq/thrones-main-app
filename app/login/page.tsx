"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleAuth = async () => {
    setLoading(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Account created successfully!"
            : "Account created. Please check your email for confirmation."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        window.location.href = "/";
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-logo">T</div>

        <h1>THRONES</h1>
        <p>CREATE YOUR WORLD.</p>

        <h2>
          {mode === "login" ? "Welcome Back" : "Create Account"}
        </h2>

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password (minimum 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          className="login-submit"
          onClick={handleAuth}
          disabled={loading || !email || password.length < 6}
        >
          {loading
            ? "Please wait..."
            : mode === "login"
              ? "LOGIN"
              : "CREATE ACCOUNT"}
        </button>

        {message && <div className="auth-message">{message}</div>}

        <div className="login-switch">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setMessage("");
            }}
          >
            {mode === "login" ? "Sign Up" : "Login"}
          </button>
        </div>

        <a href="/" className="back-home">
          ← Back to Home
        </a>
      </div>
    </main>
  );
}