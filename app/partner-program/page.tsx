"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import "./partner-program.css";

type Wallet = { wallet_type: "viewer_rewards" | "creator_earnings"; balance: number; pending_balance?: number; lifetime_earned: number; lifetime_paid: number };
type Application = { status: "pending" | "approved" | "rejected" | "suspended" };

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0);

export default function PartnerProgramPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    let refreshTimer: ReturnType<typeof setInterval> | undefined;
    const refresh = async () => {
      const [{ data: status }, { data: walletData }] = await Promise.all([
        supabase.rpc("get_thrones_partner_status"),
        supabase.rpc("get_thrones_reward_wallets"),
      ]);
      if (!active) return;
      setApplication(status ? { status: status as Application["status"] } : null);
      if (walletData) setWallets(walletData as Wallet[]);
    };
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setLoading(false); return; }
      setUserId(user.id);
      await refresh();
      if (active) {
        setLoading(false);
        refreshTimer = setInterval(refresh, 10000);
      }
    })();
    return () => { active = false; if (refreshTimer) clearInterval(refreshTimer); };
  }, []);

  async function joinProgram() {
    if (!userId) { router.push("/login?next=%2Fpartner-program"); return; }
    setSubmitting(true); setMessage("");
    const { error } = await supabase.rpc("submit_thrones_partner_application", { p_terms_version: "2026-12-v1" });
    if (error) setMessage(error.message || "Application submit nahi ho paya. Dobara try karein.");
    else {
      setApplication({ status: "pending" });
      setMessage("Application submit ho gaya. Admin review ke baad status update hoga.");
    }
    setSubmitting(false);
  }

  const viewer = wallets.find(w => w.wallet_type === "viewer_rewards");
  const creator = wallets.find(w => w.wallet_type === "creator_earnings");

  return <main className="partner-page">
    <header className="partner-top">
      <Link href="/" className="partner-back"><span className="partner-back-arrow">‹</span><span className="partner-brand-crown">♛</span><span className="partner-brand-name">THRONES</span></Link>
      <span className="partner-top-label"><i /> OFFICIAL REWARDS PROGRAM</span>
    </header>

    <section className="partner-hero">
      <div className="partner-hero-glow" aria-hidden="true" />
      <div className="partner-orbit"><div className="partner-crown">♛</div><span className="partner-orbit-star">✦</span></div>
      <span className="partner-eyebrow"><i /> YOUR CREATIVITY. YOUR COMMUNITY. YOUR REWARDS.</span>
      <h1>Make your world.<br /><em>Earn your worth.</em></h1>
      <p>Welcome to the THRONES Partner Program — a place where creators and viewers are rewarded for genuine participation.</p>
      <div className="partner-hero-actions">
        {!application && <button onClick={joinProgram} disabled={loading || submitting}>{loading ? "Checking…" : submitting ? "Submitting…" : "Join the Program"} <span>↗</span></button>}
        {application?.status === "pending" && <span className="partner-status pending">◷ Application under review</span>}
        {application?.status === "approved" && <span className="partner-status approved">♛ THRONES Partner</span>}
        {(application?.status === "rejected" || application?.status === "suspended") && <button onClick={joinProgram} disabled={submitting}>Apply again <span>↗</span></button>}
        {!userId && !loading && <small>Free to join · No follower or view target required</small>}
      </div>
      {message && <div className="partner-message" role="status">{message}</div>}
      <div className="partner-hero-proof"><span>✦ Free to join</span><span>✦ No follower minimum</span><span>✦ Genuine activity only</span></div>
    </section>

    <section className="partner-wallets">
      <div className="partner-section-title"><span>01 / TWO WAYS TO EARN</span><h2>Your passion has <em>value.</em></h2><p>Two separate reward wallets. Clear rates. Transparent history.</p></div>
      <div className="partner-wallet-grid">
        <article className="partner-wallet viewer">
          <div className="wallet-card-top"><div className="wallet-icon">▶</div><span className="wallet-chip">FOR VIEWERS</span></div>
          <span className="wallet-label">VIEWER REWARDS</span><strong>{money(viewer?.balance || 0)}</strong><small>Available balance</small>
          <div className="wallet-rate"><b>₹10</b><span>per 1,000 valid Reel views</span></div>
          <div className="wallet-foot"><span>Pending verification</span><b>{money(viewer?.pending_balance || 0)}</b></div><div className="wallet-foot"><span>Lifetime earned</span><b>{money(viewer?.lifetime_earned || 0)}</b></div>
          <div className="wallet-card-shine" aria-hidden="true" />
        </article>
        <article className="partner-wallet creator">
          <div className="wallet-card-top"><div className="wallet-icon">✦</div><span className="wallet-chip">FOR CREATORS</span></div>
          <span className="wallet-label">CREATOR EARNINGS</span><strong>{money(creator?.balance || 0)}</strong><small>Available balance</small>
          <div className="wallet-rate"><b>₹3</b><span>per 1,000 valid views</span></div>
          <div className="wallet-foot"><span>Pending verification</span><b>{money(creator?.pending_balance || 0)}</b></div><div className="wallet-foot"><span>Lifetime earned</span><b>{money(creator?.lifetime_earned || 0)}</b></div>
          <div className="wallet-card-shine" aria-hidden="true" />
        </article>
      </div>
      <div className="partner-wallet-note"><span>◈</span> Balances reflect verified credits only. Fractional paise are calculated accurately.</div>
      <Link href="/partner-program/wallet" className="partner-history-link">Explore wallets & transaction history <span>→</span></Link>
    </section>

    <section className="partner-steps">
      <div className="partner-section-title"><span>02 / HOW IT WORKS</span><h2>Simple by design. <em>Fair by default.</em></h2><p>Everyone starts with the same opportunity.</p></div>
      <div className="partner-step-grid">
        <article><div className="step-number">01</div><div className="step-symbol">♛</div><h3>Join the program</h3><p>Sign in, accept the terms and send your free application. No follower or view threshold.</p></article>
        <article><div className="step-number">02</div><div className="step-symbol">◎</div><h3>Be authentic</h3><p>Watch Reels or publish original content. Only eligible, verified activity is counted.</p></article>
        <article><div className="step-number">03</div><div className="step-symbol">✧</div><h3>Track your rewards</h3><p>See viewer rewards and creator earnings separately, with their own transaction history.</p></article>
      </div>
    </section>

    <section className="partner-payout">
      <div className="payout-icon">↗</div>
      <div className="payout-copy"><span>03 / SECURE PAYOUTS</span><h2>Your rewards, handled with care.</h2><p>Minimum withdrawal is ₹3,000. PAN, identity and bank verification are requested securely at withdrawal — never during sign-up. Every request goes through review.</p></div>
      <div className="payout-amount">₹3,000<small>minimum withdrawal</small></div>
    </section>

    <section className="partner-integrity"><span className="integrity-icon">◇</span><div><b>Built around genuine engagement</b><p>Automated traffic, fake views and repeated manipulation are excluded. Rewards depend on verified activity and program eligibility; every play is not guaranteed to earn.</p></div></section>
    <footer className="partner-disclaimer"><span className="footer-crown">♛</span><b>THRONES</b> — Beyond Entertainment <span className="footer-dot">·</span> Create Your World</footer>
  </main>;
}
