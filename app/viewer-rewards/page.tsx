"use client";
import { useCallback,useEffect,useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type Data={available_balance:number;on_hold_balance:number;lifetime_earned:number;lifetime_withdrawn:number;earned_today:number;earned_yesterday:number;earned_this_month:number;earned_last_month:number;valid_views:number;reels_watched:number;minimum_withdrawal:number;withdrawals:{id:string;amount:number;status:string;requested_at:string}[]};
type ProgramStatus={enabled:boolean;reward_per_1000_valid_views:number;minimum_withdrawal:number;eligible_content:string};
const money=(n:number)=>"₹"+Number(n||0).toFixed(2);
export default function ViewerRewardsDashboard(){
 const [data,setData]=useState<Data|null>(null),[program,setProgram]=useState<ProgramStatus|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=useCallback(async()=>{
  const [wallet,status]=await Promise.all([
   supabase.rpc("get_viewer_rewards_dashboard"),
   supabase.rpc("get_viewer_rewards_program_status")
  ]);
  if(wallet.error){setError(wallet.error.message);setLoading(false);return;}
  setData(wallet.data as Data);
  if(!status.error)setProgram(status.data as ProgramStatus);
  else setError(status.error.message);
  setLoading(false);
 },[]);
 useEffect(()=>{let active=true;load();const channel=supabase.channel("viewer-rewards-wallet").on("postgres_changes",{event:"*",schema:"private",table:"viewer_reward_wallets"},()=>{if(active)load();}).subscribe();const timer=setInterval(()=>{if(active)load();},30000);return()=>{active=false;clearInterval(timer);supabase.removeChannel(channel);};},[load]);
 if(loading)return <main className="vr-shell"><p className="vr-loading">Loading your rewards…</p></main>;
 const d=data||{available_balance:0,on_hold_balance:0,lifetime_earned:0,lifetime_withdrawn:0,earned_today:0,earned_yesterday:0,earned_this_month:0,earned_last_month:0,valid_views:0,reels_watched:0,minimum_withdrawal:3000,withdrawals:[]};
 const minimum=Number(program?.minimum_withdrawal||d.minimum_withdrawal||3000);
 const rate=Number(program?.reward_per_1000_valid_views||10);
 const progress=Math.min(100,(d.available_balance/minimum)*100);
 return <main className="vr-shell"><header className="vr-top"><Link href="/shorts">‹ <span>Reels</span></Link><b>VIEWER REWARDS</b><span>♛</span></header>
 {error&&<p className="vr-error">{error}</p>}
 {program&&!program.enabled&&<section role="status" style={{margin:"14px 0",padding:"14px 16px",borderRadius:14,border:"1px solid rgba(139,124,255,.45)",background:"rgba(139,124,255,.12)",color:"#F4F7FF"}}><b>Rewards are in pre-launch mode</b><p style={{margin:"6px 0 0",fontSize:13,lineHeight:1.5,color:"#C8D0E0"}}>Cash credits are paused while payout-provider setup, funding, fraud review and compliance checks are completed. Watching Reels does not currently create withdrawable earnings.</p></section>}
 <section className="vr-balance-card"><p>AVAILABLE BALANCE</p><div className="vr-ring" style={{background:`conic-gradient(#8B7CFF ${progress}%,rgba(255,255,255,.10) 0)`}}><div><strong>{money(d.available_balance)}</strong><small>AVAILABLE</small></div></div>
 <p className="vr-more">{d.available_balance>=minimum?"You're ready to withdraw":money(Math.max(0,minimum-d.available_balance))+" more to withdraw"}</p>
 <Link className={d.available_balance>=minimum?"vr-primary":"vr-disabled"} href={d.available_balance>=minimum?"/viewer-rewards/withdraw":"#"} aria-disabled={d.available_balance<minimum}>Withdraw to bank</Link>
 <div className="vr-balance-meta"><div><small>ON HOLD</small><b>{money(d.on_hold_balance)}</b></div><div><small>LIFETIME EARNED</small><b>{money(d.lifetime_earned)}</b></div></div></section>
 <section className="vr-section"><h2>Your earnings</h2><div className="vr-period-grid">{[["Earned today",d.earned_today],["Yesterday",d.earned_yesterday],["This month",d.earned_this_month],["Last month",d.earned_last_month]].map(([label,value])=><div className="vr-stat" key={String(label)}><small>{label}</small><b>{money(Number(value))}</b></div>)}</div></section>
 <section className="vr-section"><h2>Your activity</h2><div className="vr-stats-grid">{[["Reels watched",d.reels_watched],["Valid views",d.valid_views],["Earned",money(d.lifetime_earned)],["Withdrawn",money(d.lifetime_withdrawn)]].map(([label,value])=><div className="vr-stat" key={String(label)}><small>{label}</small><b>{value}</b></div>)}</div></section>
 <section className="vr-section"><h2>How it works</h2><div className="vr-how"><div><i>▶</i><b>Watch Reels</b></div><span>→</span><div><i>◷</i><b>90% counts</b></div><span>→</span><div><i>₹</i><b>After review</b></div></div><p className="vr-muted">₹{rate.toFixed(2)} per 1,000 valid Reel views. A Reel must reach at least 90% completion. Duplicate and suspicious activity checks apply. Rewards remain on hold until verification.</p></section>
 <section className="vr-section"><h2>Withdrawal history</h2>{d.withdrawals?.length?d.withdrawals.map(w=><div className="vr-withdraw-row" key={w.id}><div><b>{money(w.amount)}</b><small>{new Date(w.requested_at).toLocaleDateString("en-IN")}</small></div><span className={"vr-status "+w.status}>{w.status}</span></div>):<p className="vr-empty">No withdrawals yet.</p>}</section>
 <section className="vr-help"><p>Minimum ₹{minimum.toLocaleString("en-IN")} · bank account only · 18 or older</p><Link href="/viewer-rewards/withdraw">Bank account & age verification</Link><a href="mailto:support@thrones.app?subject=Viewer%20Rewards%20money%20problem">Money missing or not received? Report a money problem</a></section>
 </main>;
}
