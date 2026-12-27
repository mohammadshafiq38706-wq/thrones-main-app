"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import "./wallet.css";

type Wallet = { wallet_type: string; balance: number; pending_balance?: number; lifetime_earned: number; lifetime_paid: number };
type Activity = { id: string; wallet_type: string; entry_type: string; amount: number; description: string | null; source_video_id: string | null; created_at: string };

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

export default function PartnerWalletPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const refresh = async () => {
      const [{ data: walletData }, { data: activityData }] = await Promise.all([
        supabase.rpc("get_thrones_reward_wallets"),
        supabase.rpc("get_thrones_reward_activity", { p_limit: 50 }),
      ]);
      if (!active) return;
      if (walletData) setWallets(walletData as Wallet[]);
      if (activityData) setActivity(activityData as Activity[]);
      setLastUpdated(new Date());
    };
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await refresh();
        if (active) timer = setInterval(refresh, 10000);
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; if (timer) clearInterval(timer); };
  }, []);

  const wallet = (type: string) => wallets.find((item) => item.wallet_type === type);
  const viewer = wallet("viewer_rewards");
  const creator = wallet("creator_earnings");

  return <main className="partner-wallet-page">
    <header>
      <Link href="/partner-program">‹ Partner Program</Link>
      <h1>Your Rewards Wallets</h1>
      <p>Separate balances, verified rewards and a live transaction timeline.</p>
      <span className="wallet-live-indicator"><i /> LIVE SYNC · {lastUpdated ? "Updated just now" : "Connecting…"}</span>
    </header>
    <section className="wallet-account-grid">
      {(["viewer_rewards", "creator_earnings"] as const).map((type) => {
        const item = type === "viewer_rewards" ? viewer : creator;
        return <article key={type} className={type === "viewer_rewards" ? "viewer-wallet-card" : "creator-wallet-card"}>
          <span>{type === "viewer_rewards" ? "VIEWER REWARDS" : "CREATOR EARNINGS"}</span>
          <strong>{loading ? "—" : fmt(item?.balance || 0)}</strong>
          <small>Available balance</small>
          <div><label>Pending verification</label><b>{fmt(item?.pending_balance || 0)}</b></div><div><label>Lifetime earned</label><b>{fmt(item?.lifetime_earned || 0)}</b></div>
          <div><label>Lifetime paid</label><b>{fmt(item?.lifetime_paid || 0)}</b></div>
          <p>{type === "viewer_rewards" ? "₹10 per 1,000 verified Shorts views" : "₹3 per 1,000 verified video views"}</p>
        </article>;
      })}
    </section>
    <section className="wallet-history-list">
      <div className="wallet-history-heading"><div><span>YOUR ACTIVITY</span><h2>Reward history</h2></div><small>Auto-refreshes every 10 seconds</small></div>
      {!activity.length ? <div className="wallet-history-empty"><div>↗</div><h2>No rewards yet</h2><p>When a valid Short view or creator view is verified, the reward will appear here automatically.</p><small>Only approved Partner Program accounts earn wallet credits.</small></div> :
        <div className="wallet-activity-items">{activity.map((entry) => {
          const debit = entry.entry_type === "withdrawal_debit" || entry.entry_type === "adjustment_debit";
          return <article className="wallet-activity-row" key={entry.id}>
            <span className={debit ? "activity-icon debit" : "activity-icon"}>{debit ? "↗" : "✦"}</span>
            <div className="activity-description"><b>{entry.description || (entry.wallet_type === "viewer_rewards" ? "Viewer reward" : "Creator earning")}</b><small>{entry.wallet_type === "viewer_rewards" ? "Viewer Rewards" : "Creator Earnings"} · {new Date(entry.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></div>
            <strong className={debit ? "activity-amount debit" : "activity-amount"}>{debit ? "−" : "+"}{fmt(Number(entry.amount))}</strong>
          </article>;
        })}</div>}
    </section>
    <p className="wallet-minimum">Minimum withdrawal: <b>₹3,000</b> · PAN and bank verification required at withdrawal.</p>
  </main>;
}
