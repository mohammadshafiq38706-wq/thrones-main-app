"use client";

import { useEffect } from "react";
import { supabase } from "../lib/supabase";

type TelemetryWindow = Window & { __thronesTelemetrySession?: string };

function sessionId() {
  const w = window as TelemetryWindow;
  if (!w.__thronesTelemetrySession) {
    w.__thronesTelemetrySession = window.crypto.randomUUID();
  }
  return w.__thronesTelemetrySession;
}
function deviceType() {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "mobile";
  return "desktop";
}
function browserFamily() {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Other";
}
async function record(name: string, sid: string) {
  try {
    await supabase.rpc("telemetry_record_event", {
      p_session_id: sid,
      p_event_name: name,
      p_entity_id: null,
      p_duration_seconds: 0,
      p_device_type: deviceType(),
      p_browser_family: browserFamily(),
      p_metadata: { visibility: document.visibilityState },
    });
  } catch {
    // Telemetry is best-effort and must never interrupt the product experience.
  }
}

export default function TelemetryTracker() {
  useEffect(() => {
    let currentUser: string | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let disposed = false;

    const stop = async () => {
      if (timer) clearInterval(timer);
      timer = null;
      const sid = (window as TelemetryWindow).__thronesTelemetrySession;
      if (sid && currentUser) await record("session_ended", sid);
      (window as TelemetryWindow).__thronesTelemetrySession = undefined;
      currentUser = null;
    };
    const start = async (userId: string | null) => {
      if (disposed || !userId || currentUser === userId) return;
      if (currentUser) await stop();
      currentUser = userId;
      const sid = sessionId();
      await record("session_started", sid);
      timer = setInterval(() => {
        if (document.visibilityState === "visible") void record("session_heartbeat", sid);
      }, 45000);
    };

    void supabase.auth.getSession().then(({ data }) => start(data.session?.user.id ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) void stop();
      else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        void start(session.user.id);
      }
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible" && currentUser) {
        const sid = (window as TelemetryWindow).__thronesTelemetrySession;
        if (sid) void record("session_heartbeat", sid);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      listener.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer) clearInterval(timer);
      const sid = (window as TelemetryWindow).__thronesTelemetrySession;
      if (sid && currentUser) void record("session_ended", sid);
    };
  }, []);
  return null;
}
