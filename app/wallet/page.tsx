"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import BottomNavigation from "../components/BottomNavigation";
import "./wallet.css";

type Wallet = { balance:number; pending_balance:number; lifetime_earned:number; lifetime_paid:number; minimum_withdrawal:number };
type Transaction = { wallet_type:string; entry_type:string; amount:number; description:string|null; created_at:string; status:string|null };
type Withdrawal = { id:string; wallet_type:string; amount:number; status:string; requested_at:string; payment_reference:string|null };
type Dashboard = {
  currency:string;
  wallets:{creator_earnings:Wallet;viewer_rewards:Wallet;gaming:Wallet};
  referrals:{earned_total:number;pending_total:number};
  transactions:Transaction[];
  withdrawals:Withdrawal[];
  updated_at:string;
};
const emptyWallet:Wallet={balance:0,pending_balance:0,lifetime_earned:0,lifetime_paid:0,minimum_withdrawal:0};
const money=(v:number)=>"₹"+Number(v||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const labels:Record<string,string>={creator_earnings:"Creator Earnings",viewer_rewards:"Viewer Rewards",gaming:"Gaming Rewards"};
const debit=(type:string)=>/withdraw|debit|paid|deduct/i.test(type);
export default function UnifiedWalletPage(){
  const [data,setData]=useState<Dashboard|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [lastUpdated,setLastUpdated]=useState("");
  const load=useCallback(async()=>{
    try{
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(authError) throw authError;
      if(!user){setError("Sign in to view your THRONES wallets.");setData(null);setLoading(false);return;}
      const {data:result,error:rpcError}=await supabase.rpc("get_my_unified_wallet_dashboard");
      if(rpcError) throw rpcError;
      setData(result as Dashboard);
      setLastUpdated(new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}));
      setError("");
    }catch(e){setError(e instanceof Error?e.message:"Wallet information is temporarily unavailable.");}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{void load();const timer=window.setInterval(()=>void load(),30000);return()=>window.clearInterval(timer);},[load]);
  const wallets=data?.wallets||{creator_earnings:emptyWallet,viewer_rewards:emptyWallet,gaming:emptyWallet};
  const total=Object.values(wallets).reduce((sum,w)=>sum+Number(w.balance||0),0);
  const pending=Object.values(wallets).reduce((sum,w)=>sum+Number(w.pending_balance||0),0);
  const earned=Object.values(wallets).reduce((sum,w)=>sum+Number(w.lifetime_earned||0),0);
  const paid=Object.values(wallets).reduce((sum,w)=>sum+Number(w.lifetime_paid||0),0);
  return <main className="th-wallet-page">
    <header className="th-wallet-header"><Link href="/profile" aria-label="Back to profile">‹</Link><div><small>THRONES FINANCE</small><b>MY WALLETS</b></div><button onClick={()=>void load()} aria-label="Refresh wallet">↻</button></header>
    <div className="th-wallet-wrap">
      <section className="th-wallet-hero">
        <div className="th-wallet-hero-top"><span>COMBINED AVAILABLE BALANCE</span><i>♛</i></div>
        <strong>{money(total)}</strong>
        <p>Across your separate THRONES wallets</p>
        <div className="th-wallet-hero-stats"><div><small>ON HOLD</small><b>{money(pending)}</b></div><div><small>LIFETIME EARNED</small><b>{money(earned)}</b></div><div><small>WITHDRAWN</small><b>{money(paid)}</b></div></div>
      </section>
      {error&&<div className="th-wallet-alert">{error}{!data&&<Link href="/login?next=%2Fwallet"> Sign in</Link>}</div>}
      {loading&&!data?<div className="th-wallet-loading">Loading secure wallet data…</div>:<>
        <div className="th-wallet-section-head"><div><small>YOUR MONEY, ORGANIZED</small><h1>Wallet overview</h1></div><span>INR · ₹</span></div>
        <section className="th-wallet-grid">
          {([
            ["creator_earnings","♛","CREATOR EARNINGS","From eligible creator activity"],
            ["viewer_rewards","▶","VIEWER REWARDS","Rewards from eligible Reel views"],
            ["gaming","✦","GAMING REWARDS","Approved contest prizes"]
          ] as const).map(([key,icon,title,subtitle])=>{
            const w=wallets[key];
            return <article className={"th-wallet-card "+key} key={key}>
              <div className="th-wallet-card-top"><span>{icon}</span><small>{title}</small><b>↗</b></div>
              <strong>{money(w.balance)}</strong><p>{subtitle}</p>
              <div className="th-wallet-card-meta"><div><small>ON HOLD</small><b>{money(w.pending_balance)}</b></div><div><small>LIFETIME EARNED</small><b>{money(w.lifetime_earned)}</b></div></div>
              <footer><span>Minimum withdrawal</span><b>{money(w.minimum_withdrawal)}</b></footer>
            </article>;
          })}
        </section>
        <section className="th-wallet-referral">
          <div><small>REFERRAL EARNINGS TRACKER</small><h2>{money(data?.referrals.earned_total||0)}</h2><p>Recorded referral earnings · included in creator earnings accounting only when settled there.</p></div>
          <div className="th-wallet-referral-pending"><small>PENDING REFERRALS</small><b>{money(data?.referrals.pending_total||0)}</b></div>
        </section>
        <section className="th-wallet-panel">
          <div className="th-wallet-panel-head"><div><small>YOUR ACCOUNT ACTIVITY</small><h2>Recent transactions</h2></div><span>{data?.transactions.length||0} records</span></div>
          {data?.transactions.length?data.transactions.map((t,i)=><div className="th-wallet-row" key={i}>
            <div className="th-wallet-row-icon">{t.wallet_type==="gaming"?"✦":t.wallet_type==="viewer_rewards"?"▶":"♛"}</div>
            <div className="th-wallet-row-main"><b>{t.description||t.entry_type.replaceAll("_"," ")}</b><small>{labels[t.wallet_type]||t.wallet_type} · {new Date(t.created_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</small></div>
            <div className="th-wallet-row-amount"><b className={debit(t.entry_type)?"negative":"positive"}>{debit(t.entry_type)?"−":"+"}{money(Math.abs(Number(t.amount||0)))}</b>{t.status&&<small>{t.status.replaceAll("_"," ")}</small>}</div>
          </div>):<div className="th-wallet-empty"><span>◷</span><b>No transactions yet</b><p>Your verified wallet activity will appear here.</p></div>}
        </section>
        <section className="th-wallet-panel">
          <div className="th-wallet-panel-head"><div><small>PAYOUT TRACKING</small><h2>Withdrawal history</h2></div><span>{data?.withdrawals.length||0} requests</span></div>
          {data?.withdrawals.length?data.withdrawals.map(w=><div className="th-wallet-row" key={w.id}>
            <div className="th-wallet-row-icon">↗</div><div className="th-wallet-row-main"><b>{labels[w.wallet_type]||w.wallet_type}</b><small>{new Date(w.requested_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</small>{w.payment_reference&&<small>Reference: {w.payment_reference}</small>}</div>
            <div className="th-wallet-row-amount"><b>{money(w.amount)}</b><small className={"th-wallet-status "+w.status.toLowerCase()}>{w.status.replaceAll("_"," ")}</small></div>
          </div>):<div className="th-wallet-empty"><span>⌁</span><b>No withdrawal requests</b><p>When you request a withdrawal, its review and payout status will show here.</p></div>}
        </section>
        <div className="th-wallet-safety"><b>🔒 Your wallets stay separate</b><p>Creator earnings, viewer rewards and gaming prizes are tracked independently. Balances shown here are read-only. No automatic bank transfer is initiated from this dashboard.</p></div>
        <p className="th-wallet-updated">Updated {lastUpdated||"—"} · Refreshes automatically</p>
      </>}
    </div>
    <BottomNavigation/>
  </main>;
}
