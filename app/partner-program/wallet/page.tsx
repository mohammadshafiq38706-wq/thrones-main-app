"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import "./wallet.css";
type Wallet={wallet_type:string;balance:number;lifetime_earned:number;lifetime_paid:number};
export default function PartnerWalletPage(){
 const [wallets,setWallets]=useState<Wallet[]>([]);const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(user){const {data}=await supabase.rpc("get_thrones_reward_wallets");if(active&&data)setWallets(data as Wallet[]);}setLoading(false);})();return()=>{active=false;};},[]);
 const fmt=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2,maximumFractionDigits:2}).format(n||0);
 return <main className="partner-wallet-page"><header><Link href="/partner-program">‹ Partner Program</Link><h1>Your Wallets</h1><p>Viewer rewards and creator earnings stay separate.</p></header><section className="wallet-account-grid">{(["viewer_rewards","creator_earnings"] as const).map((type)=>(<article key={type}><span>{type==="viewer_rewards"?"VIEWER REWARDS":"CREATOR EARNINGS"}</span><strong>{loading?"—":fmt(wallets.find(w=>w.wallet_type===type)?.balance||0)}</strong><small>Available balance</small><div><label>Lifetime earned</label><b>{fmt(wallets.find(w=>w.wallet_type===type)?.lifetime_earned||0)}</b></div><div><label>Lifetime paid</label><b>{fmt(wallets.find(w=>w.wallet_type===type)?.lifetime_paid||0)}</b></div></article>))}</section><section className="wallet-history-empty"><div>↗</div><h2>Transaction history</h2><p>Your verified reward credits and approved payouts will appear here.</p><small>No transactions to show yet.</small></section><p className="wallet-minimum">Minimum withdrawal: <b>₹3,000</b> · PAN and bank verification required.</p></main>;
}