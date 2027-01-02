"use client";
import {useCallback,useEffect,useState} from "react";
import {supabase} from "../../../../lib/supabase";
type Contest={id:string;contest_type:string;contest_name:string;starts_at:string;ends_at:string;status:string;max_players:number;prize_pool:number};
type LedgerRow={id:string;entry_type:string;amount:number;balance_after:number;description:string|null;created_at:string};
type Withdrawal={id:string;amount:number;status:string;requested_at:string;payment_reference?:string|null};
type Wallet={available_balance:number;lifetime_credited:number;lifetime_withdrawn:number;minimum_withdrawal:number};
type Props={onBack:()=>void;onJoin:(id:string)=>void;busy:boolean;error:string;notice:string;countdown:number|null};
const money=(value:number)=>"₹"+Number(value||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
export default function ArenaContestLobby({onBack,onJoin,busy,error,notice,countdown}:Props){
 const [rows,setRows]=useState<Contest[]>([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState("");
 const [wallet,setWallet]=useState<Wallet|null>(null),[ledger,setLedger]=useState<LedgerRow[]>([]),[withdrawals,setWithdrawals]=useState<Withdrawal[]>([]);
 const [walletLoading,setWalletLoading]=useState(true),[walletError,setWalletError]=useState(""),[amount,setAmount]=useState(""),[userNote,setUserNote]=useState(""),[submitting,setSubmitting]=useState(false),[walletNotice,setWalletNotice]=useState("");
 const refreshWallet=useCallback(async()=>{
   setWalletLoading(true);setWalletError("");
   try{
     const {data:{user},error:authError}=await supabase.auth.getUser();if(authError)throw authError;if(!user)throw new Error("Sign in to view your contest wallet.");
     const [w,a]=await Promise.all([supabase.rpc("arena_get_my_wallet"),supabase.rpc("arena_get_my_wallet_activity",{p_limit:10})]);
     if(w.error)throw w.error;if(a.error)throw a.error;
     setWallet(w.data as Wallet);setLedger(Array.isArray(a.data?.ledger)?a.data.ledger:[]);setWithdrawals(Array.isArray(a.data?.withdrawals)?a.data.withdrawals:[]);
   }catch(e){setWalletError(e instanceof Error?e.message:"Wallet could not be loaded.");}
   finally{setWalletLoading(false);}
 },[]);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await supabase.from("arena_contests").select("id,contest_type,contest_name,starts_at,ends_at,status,max_players,prize_pool").eq("contest_type","hourly").in("status",["open","upcoming"]).order("starts_at",{ascending:true}).limit(30);if(!active)return;if(error)setLoadError(error.message);else setRows((data??[]) as Contest[]);setLoading(false);}void load();const timer=window.setInterval(()=>void load(),30000);void refreshWallet();return()=>{active=false;window.clearInterval(timer);};},[refreshWallet]);
 const requestWithdrawal=async()=>{
   const value=Number(amount);if(!Number.isFinite(value)||value<3000){setWalletError("Minimum withdrawal is ₹3,000.");return;}
   setSubmitting(true);setWalletError("");setWalletNotice("");
   try{const {data,error}=await supabase.rpc("arena_request_wallet_withdrawal",{p_amount:value,p_user_note:userNote.trim()||null});if(error)throw error;if(!data?.success)throw new Error("Withdrawal request could not be submitted.");setAmount("");setUserNote("");setWalletNotice("Withdrawal request submitted. Owner review is pending.");await refreshWallet();}
   catch(e){setWalletError(e instanceof Error?e.message:"Withdrawal request failed.");}
   finally{setSubmitting(false);}
 };
 const panel:React.CSSProperties={width:"min(600px,calc(100vw - 32px))",maxHeight:"88vh",overflowY:"auto",padding:24,borderRadius:24,border:"1px solid rgba(139,124,255,.35)",background:"linear-gradient(145deg,#151F31,#090D18)",color:"#F4F7FF",boxShadow:"0 24px 90px #0008"};
 const card:React.CSSProperties={padding:14,borderRadius:14,border:"1px solid #98A5BC33",background:"#090D18aa"};
 return <section style={{position:"fixed",inset:0,zIndex:100,display:"grid",placeItems:"center",padding:16,background:"#04070eee",backdropFilter:"blur(12px)"}}><div style={panel}>
 <div style={{color:"#8B7CFF",fontSize:12,letterSpacing:3,fontWeight:800}}>THRONES • GAMING ARENA</div><h1 style={{margin:"8px 0",fontSize:30}}>WORMS CONTESTS</h1><p style={{color:"#98A5BC"}}>Real players only · Free entry · Global leaderboard</p>
 <section style={{...card,margin:"18px 0",borderColor:"#8B7CFF66"}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}><h2 style={{margin:0,fontSize:19}}>♛ Contest Wallet</h2><button onClick={()=>void refreshWallet()} disabled={walletLoading} style={{background:"transparent",border:"1px solid #98A5BC66",color:"#F4F7FF",borderRadius:8,padding:"6px 10px"}}>{walletLoading?"Refreshing…":"Refresh"}</button></div>
  {walletLoading&&!wallet&&<p style={{color:"#98A5BC"}}>Loading secure wallet…</p>}
  {wallet&&<><div style={{fontSize:28,fontWeight:900,color:"#63E6BE",marginTop:12}}>{money(wallet.available_balance)}</div><div style={{color:"#98A5BC",fontSize:12}}>Available balance</div>
   <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,margin:"14px 0"}}><div><b>{money(wallet.lifetime_credited)}</b><div style={{fontSize:12,color:"#98A5BC"}}>Total prizes credited</div></div><div><b>{money(wallet.lifetime_withdrawn)}</b><div style={{fontSize:12,color:"#98A5BC"}}>Total withdrawn</div></div></div>
   <div style={{display:"grid",gap:8}}><label htmlFor="arena-withdraw-amount" style={{fontSize:13,color:"#98A5BC"}}>Withdrawal amount (minimum ₹3,000)</label><input id="arena-withdraw-amount" type="number" min="3000" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Enter amount in ₹" style={{padding:11,borderRadius:9,border:"1px solid #98A5BC55",background:"#090D18",color:"#F4F7FF"}}/><input value={userNote} onChange={e=>setUserNote(e.target.value)} maxLength={500} placeholder="Optional note for owner" style={{padding:11,borderRadius:9,border:"1px solid #98A5BC55",background:"#090D18",color:"#F4F7FF"}}/><button disabled={submitting||walletLoading} onClick={()=>void requestWithdrawal()} style={{padding:11,border:0,borderRadius:9,background:"#8B7CFF",color:"#fff",fontWeight:800}}>{submitting?"SUBMITTING…":"REQUEST WITHDRAWAL"}</button></div>
  </>}
  {walletError&&<p role="alert" style={{color:"#FF8297"}}>{walletError}</p>}{walletNotice&&<p role="status" style={{color:"#63E6BE"}}>{walletNotice}</p>}
  <h3 style={{fontSize:14,margin:"18px 0 8px"}}>Recent wallet activity</h3>{ledger.length===0&&withdrawals.length===0?<p style={{fontSize:12,color:"#98A5BC"}}>No wallet transactions yet. Approved contest prizes will appear here.</p>:<div style={{display:"grid",gap:7}}>{ledger.map(item=><div key={item.id} style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:12}}><span>{item.description||item.entry_type}<small style={{display:"block",color:"#98A5BC"}}>{new Date(item.created_at).toLocaleString()}</small></span><b style={{color:item.amount>=0?"#63E6BE":"#FF8297"}}>{item.amount>=0?"+":"−"}{money(Math.abs(item.amount))}</b></div>)}{withdrawals.map(item=><div key={item.id} style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:12}}><span>Withdrawal · {item.status.replaceAll("_"," ")}<small style={{display:"block",color:"#98A5BC"}}>{new Date(item.requested_at).toLocaleString()}</small></span><b>{money(item.amount)}</b></div>)}</div>}
 </section>
 <div style={{padding:12,borderRadius:12,background:"#63E6BE14",color:"#63E6BE",margin:"16px 0"}}>{countdown!==null?"Match countdown: "+countdown:notice}</div>
 {loading&&<p>Loading contests…</p>}{loadError&&<p role="alert">{loadError}</p>}{!loading&&!loadError&&!rows.length&&<p>No open or upcoming hourly contests.</p>}
 <div style={{display:"grid",gap:12}}>{rows.map(c=><article key={c.id} style={card}>
 <div style={{display:"flex",justifyContent:"space-between",gap:12}}><strong>{c.contest_name}</strong><b style={{color:c.status==="open"?"#63E6BE":"#FFD166"}}>{c.status.toUpperCase()}</b></div>
 <p style={{color:"#98A5BC",fontSize:13}}>1-hour contest · {new Date(c.starts_at).toLocaleString()}</p>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><b style={{color:"#63E6BE"}}>Prize ₹{c.prize_pool}</b><button disabled={busy||c.status!=="open"} onClick={()=>onJoin(c.id)} style={{border:0,borderRadius:10,padding:"11px 16px",background:"#63E6BE",fontWeight:800,color:"#090D18"}}>{busy?"CONNECTING…":c.status==="open"?"JOIN CONTEST":"COMING SOON"}</button></div></article>)}</div>
 {error&&<p role="alert" style={{color:"#FF8297"}}>{error}</p>}<button onClick={onBack} disabled={busy} style={{marginTop:20,padding:10,borderRadius:10,background:"transparent",border:"1px solid #98A5BC55",color:"#F4F7FF"}}>BACK</button>
 </div></section>;
}