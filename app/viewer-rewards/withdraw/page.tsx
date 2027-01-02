"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
export default function ViewerRewardsWithdraw(){
 const [amount,setAmount]=useState("3000"),[bankId,setBankId]=useState(""),[bankStatus,setBankStatus]=useState("not_added"),[ageStatus,setAgeStatus]=useState("not_verified"),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{supabase.rpc("get_viewer_reward_payout_setup").then(({data,error})=>{if(error){setMessage(error.message);return;}setAgeStatus(data?.age_status||"not_verified");const bank=data?.bank_accounts?.[0];if(bank){setBankId(bank.id);setBankStatus(bank.verification_status);}});},[]);
 async function declareAge(){setBusy(true);const {error}=await supabase.rpc("declare_viewer_reward_age");setMessage(error?error.message:"18+ declaration submitted. Verification is pending.");setAgeStatus(error?"not_verified":"pending");setBusy(false);}
 async function submit(){setBusy(true);setMessage("");const {data,error}=await supabase.rpc("submit_viewer_reward_withdrawal",{p_amount:Number(amount),p_bank_account_id:bankId});setMessage(error?error.message:`Withdrawal request submitted: ${data}`);setBusy(false);}
 const canWithdraw=Number(amount)>=3000&&bankStatus==="verified"&&ageStatus==="verified";
 return <main className="vr-shell"><header className="vr-top"><Link href="/viewer-rewards">‹ <span>Rewards</span></Link><b>WITHDRAW TO BANK</b><span>₹</span></header>
 <section className="vr-section vr-form-card"><h1>Bank withdrawal</h1><p className="vr-muted">Withdrawals are processed only to a verified bank account.</p>
 <label>Withdrawal amount (₹)<input inputMode="decimal" type="number" min="3000" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 <div className="vr-verify-row"><div><b>Bank account</b><small>{bankStatus==="verified"?"Verified bank account available":bankStatus==="pending"?"Verification pending":"No verified bank account linked"}</small></div><span>{bankStatus==="verified"?"✓":"…"}</span></div>
 <div className="vr-bank-note">Secure bank linking is handled through the payout provider. Raw account numbers are never stored in this app database. Bank-link provider setup is required before adding an account.</div>
 <div className="vr-verify-row"><div><b>Age verification (18+)</b><small>{ageStatus==="verified"?"Verified":ageStatus==="pending"?"Verification pending":"Not verified"}</small></div><button onClick={declareAge} disabled={busy||ageStatus==="pending"||ageStatus==="verified"}>{ageStatus==="verified"?"Verified":ageStatus==="pending"?"Pending":"I am 18 or older"}</button></div>
 <p className="vr-terms">Minimum ₹3,000 · bank account only · 18 or older</p>
 <button className={canWithdraw?"vr-primary":"vr-disabled"} disabled={!canWithdraw||busy} onClick={submit}>{busy?"Please wait…":"Request withdrawal"}</button>
 {message&&<p className="vr-feedback">{message}</p>}
 </section></main>;
}