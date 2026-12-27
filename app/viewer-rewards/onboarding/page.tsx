"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const slides = [
  { icon:"✦", title:"Watch to Earn", body:"Enjoy the Reels you love and earn rewards for genuine watching.", detail:"₹10 for every 1,000 valid views." },
  { icon:"▶", title:"Watch Reels & Earn", body:"Just watch naturally. No extra taps, claims or daily check-ins.", detail:"Your watch time is tracked automatically." },
  { icon:"◈", title:"Discover Reels", body:"Explore original videos from creators and discover something new.", detail:"Only published creator Reels appear in your feed." },
  { icon:"◷", title:"Valid Views Count Automatically", body:"A regular video needs 15 seconds of genuine watch time. A short Reel needs 90% completion.", detail:"Seeking, replay spam and duplicate daily views do not earn again." },
  { icon:"◎", title:"Your Rewards, Your Control", body:"Verified rewards become available. Suspicious activity may be held for review.", detail:"Withdraw to a verified bank account from ₹20.00." },
  { icon:"♛", title:"You're Ready", body:"Start watching Reels. Your valid views and rewards will appear in your dashboard.", detail:"Minimum ₹20.00 · bank account only · 18 or older." },
];

export default function ViewerRewardsOnboarding() {
  const [step,setStep]=useState(0), [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const router=useRouter();
  async function finish(){
    setSaving(true); setError("");
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){router.push("/login?next=%2Fviewer-rewards%2Fonboarding");return;}
    const {error}=await supabase.rpc("complete_viewer_rewards_onboarding");
    if(error){setError(error.message);setSaving(false);return;}
    router.replace("/shorts");
  }
  const item=slides[step];
  return <main className="vr-onboarding">
    <header><span className="vr-brand">THRONES <i>REWARDS</i></span><button onClick={finish} disabled={saving}>Skip</button></header>
    <section className="vr-slide">
      <div className="vr-orbit"><span>{item.icon}</span><b>₹</b></div>
      <p className="vr-eyebrow">VIEWER REWARDS · {step+1} OF 6</p>
      <h1>{item.title}</h1><p className="vr-copy">{item.body}</p>
      <div className="vr-rule"><strong>₹10</strong><span>per 1,000 valid views</span><small>{item.detail}</small></div>
    </section>
    <footer>
      <div className="vr-dots">{slides.map((_,i)=><button key={i} aria-label={`Go to screen ${i+1}`} className={i===step?"active":""} onClick={()=>setStep(i)}/>)}</div>
      {error&&<p className="vr-error">{error}</p>}
      <div className="vr-controls"><button className="vr-back" onClick={()=>setStep(s=>Math.max(0,s-1))} disabled={step===0}>Back</button>
      {step===slides.length-1?<button className="vr-primary" onClick={finish} disabled={saving}>{saving?"Please wait…":"Start Watching"}</button>:<button className="vr-primary" onClick={()=>setStep(s=>Math.min(slides.length-1,s+1))}>Next</button>}</div>
    </footer>
  </main>;
}