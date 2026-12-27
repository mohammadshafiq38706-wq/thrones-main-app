"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import "./partner-program.css";

type Wallet = { wallet_type: "viewer_rewards" | "creator_earnings"; balance: number; lifetime_earned: number; lifetime_paid: number };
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
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { setLoading(false); return; }
      setUserId(user.id);
      const { data: app } = await supabase.from("thrones_partner_applications").select("status").eq("user_id", user.id).maybeSingle();
      if (active && app) setApplication(app as Application);
      const { data: walletData } = await supabase.rpc("get_thrones_reward_wallets");
      if (active && walletData) setWallets(walletData as Wallet[]);
      setLoading(false);
    })();
    return () => { active = false; };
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
    <header className="partner-top"><Link href="/" className="partner-back">‹ <span>THRONES</span></Link><span className="partner-top-label">REWARDS & CREATOR PROGRAM</span></header>
    <section className="partner-hero">
      <div className="partner-orbit"><div className="partner-crown">♛</div></div>
      <span className="partner-eyebrow">YOUR EFFORT. YOUR REWARD.</span>
      <h1>THRONES <em>Partner</em><br/>Program</h1>
      <p>Create, watch and grow. Every eligible creator can apply, and viewers can earn from valid Reel watching.</p>
      <div className="partner-hero-actions">
        {!application && <button onClick={joinProgram} disabled={loading || submitting}>{submitting ? "Submitting…" : "Join the Program"} <span>↗</span></button>}
        {application?.status === "pending" && <span className="partner-status pending">◷ Application under review</span>}
        {application?.status === "approved" && <span className="partner-status approved">♛ THRONES Partner</span>}
        {(application?.status === "rejected" || application?.status === "suspended") && <button onClick={joinProgram} disabled={submitting}>Apply again <span>↗</span></button>}
        {!userId && !loading && <small>Sign in to apply. No follower or view target required.</small>}
      </div>
      {message && <div className="partner-message" role="status">{message}</div>}
    </section>

    <section className="partner-wallets">
      <div className="partner-section-title"><span>YOUR REWARDS</span><h2>Two ways to earn</h2><p>Separate balances and transaction records.</p></div>
      <div className="partner-wallet-grid">
        <article className="partner-wallet viewer"><div className="wallet-icon">▶</div><span className="wallet-label">VIEWER REWARDS</span><strong>{money(viewer?.balance || 0)}</strong><small>Available balance</small><div className="wallet-rate">₹10 <span>/ 1,000 valid Reel views</span></div><div className="wallet-foot"><span>Lifetime earned</span><b>{money(viewer?.lifetime_earned || 0)}</b></div></article>
        <article className="partner-wallet creator"><div className="wallet-icon">✦</div><span className="wallet-label">CREATOR EARNINGS</span><strong>{money(creator?.balance || 0)}</strong><small>Available balance</small><div className="wallet-rate">₹3 <span>/ 1,000 valid views</span></div><div className="wallet-foot"><span>Lifetime earned</span><b>{money(creator?.lifetime_earned || 0)}</b></div></article>
      </div>
      <div className="partner-wallet-note">Balances show verified credits only. Reward calculation keeps fractional paise accurately.</div>
      <Link href="/partner-program/wallet" className="partner-history-link">View wallet & transaction history <span>→</span></Link>
    </section>

    <section className="partner-steps">
      <div className="partner-section-title"><span>SIMPLE & OPEN</span><h2>Everyone gets a chance</h2><p>No minimum followers. No minimum views. No account-age requirement.</p></div>
      <div className="partner-step-grid"><article><b>01</b><h3>Join free</h3><p>Sign in and accept the program terms. That’s all to apply.</p></article><article><b>02</b><h3>Stay genuine</h3><p>Only real, eligible activity counts. Bots, fake views and manipulation are excluded.</p></article><article><b>03</b><h3>Get rewarded</h3><p>Track your viewer rewards and creator earnings separately.</p></article></div>
    </section>

    <section className="partner-payout"><div><span>PAYOUT INFORMATION</span><h2>Withdraw from ₹3,000</h2><p>PAN and bank verification are requested securely when you apply for a withdrawal. Every payout is reviewed before payment.</p></div><div className="payout-amount">₹3,000<small>minimum withdrawal</small></div></section>
    <footer className="partner-disclaimer">Valid views are subject to playback verification, eligibility rules and anti-fraud checks. Rewards are not guaranteed for every play.</footer>
  </main>;
}
