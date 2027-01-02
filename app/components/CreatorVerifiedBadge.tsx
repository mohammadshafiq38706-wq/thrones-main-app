"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const VERIFICATION_CACHE_TTL_MS = 60_000;
const verificationCache = new Map<
  string,
  { promise: Promise<boolean>; expiresAt: number }
>();

async function checkVerified(userId: string): Promise<boolean> {
  const existing = verificationCache.get(userId);
  if (existing && existing.expiresAt > Date.now()) return existing.promise;
  if (existing) verificationCache.delete(userId);

  const request: Promise<boolean> = (async () => {
    try {
      const { data, error } = await supabase
        .from("creator_verification_subscriptions")
        .select("user_id")
        .eq("user_id", userId)
        .eq("payment_status", "paid")
        .eq("identity_status", "approved")
        .eq("application_status", "approved")
        .eq("subscription_status", "active")
        .gt("ends_at", new Date().toISOString())
        .limit(1)
        .maybeSingle();

      if (error) {
        verificationCache.delete(userId);
        return false;
      }

      const verified = Boolean(data?.user_id);
      if (!verified) verificationCache.delete(userId);
      return verified;
    } catch {
      verificationCache.delete(userId);
      return false;
    }
  })();

  verificationCache.set(userId, {
    promise: request,
    expiresAt: Date.now() + VERIFICATION_CACHE_TTL_MS,
  });
  return request;
}

type CreatorVerifiedBadgeProps = {
  userId: string;
  className?: string;
};

export default function CreatorVerifiedBadge({
  userId,
  className = "",
}: CreatorVerifiedBadgeProps) {
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    let active = true;
    if (!userId) {
      setVerified(false);
      return;
    }
    void checkVerified(userId).then((value) => {
      if (active) setVerified(value);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (!verified) return null;

  return (
    <span
      className={`th-creator-verified-badge ${className}`.trim()}
      title="THRONES verified creator"
      aria-label="THRONES verified creator"
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path d="m5.5 10.2 2.8 2.7 6.2-6.1" fill="none" stroke="#090D18" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Verified</span>
      <style jsx>{`
        .th-creator-verified-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          vertical-align: middle;
          white-space: nowrap;
          color: #63E6BE;
          font-size: 10px;
          line-height: 1;
          font-weight: 800;
          letter-spacing: .25px;
        }
        .th-creator-verified-badge svg {
          width: 15px;
          height: 15px;
          flex: 0 0 15px;
        }
      `}</style>
    </span>
  );
}
