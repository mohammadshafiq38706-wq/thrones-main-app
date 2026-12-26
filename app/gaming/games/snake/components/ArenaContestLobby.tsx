"use client";
import {useEffect,useState} from "react";
import {supabase} from "../../../../lib/supabase";
type Contest={id:string;contest_type:string;contest_name:string;starts_at:string;ends_at:string;status:string;max_players:number;prize_pool:number};
type Props={onBack:()=>void;onJoin:(id:string)=>void;busy:boolean;error:string;notice:string;countdown:number|null};
export default function ArenaContestLobby({onBack,onJoin,busy,error,notice,countdown}:Props){
 const [rows,setRows]=useState<Contest[]>([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState("");
 useEffect(()=>{let active=true;async function load(){const {data,error}=await supabase.from("arena_contests").select("id,contest_type,contest_name,starts_at,ends_at,status,max_players,prize_pool").in("status",["open","upcoming"]).order("starts_at",{ascending:true}).limit(30);if(!active)return;if(error)setLoadError(error.message);else setRows((data??[]) as Contest[]);setLoading(false);}void load();const timer=window.setInterval(()=>void load(),30000);return()=>{active=false;window.clearInterval(timer);};},[]);
 const panel:React.CSSProperties={width:"min(560px,calc(100vw - 32px))",maxHeight:"82vh",overflowY:"auto",padding:24,borderRadius:24,border:"1px solid rgba(139,124,255,.35)",background:"linear-gradient(145deg,#151F31,#090D18)",color:"#F4F7FF",boxShadow:"0 24px 90px #0008"};
 return <section style={{position:"fixed",inset:0,zIndex:100,display:"grid",placeItems:"center",padding:16,background:"#04070eee",backdropFilter:"blur(12px)"}}><div style={panel}>
 <div style={{color:"#8B7CFF",fontSize:12,letterSpacing:3,fontWeight:800}}>THRONES • GAMING ARENA</div><h1 style={{margin:"8px 0",fontSize:30}}>WORMS CONTESTS</h1><p style={{color:"#98A5BC"}}>Real players only · Free entry · Global leaderboard</p>
 <div style={{padding:12,borderRadius:12,background:"#63E6BE14",color:"#63E6BE",margin:"16px 0"}}>{countdown!==null?"Match countdown: "+countdown:notice}</div>
 {loading&&<p>Loading contests…</p>}{loadError&&<p role="alert">{loadError}</p>}{!loading&&!loadError&&!rows.length&&<p>No open or upcoming contests.</p>}
 <div style={{display:"grid",gap:12}}>{rows.map(c=><article key={c.id} style={{padding:16,borderRadius:16,border:"1px solid #98A5BC33",background:"#090D18aa"}}>
 <div style={{display:"flex",justifyContent:"space-between",gap:12}}><strong>{c.contest_name}</strong><b style={{color:c.status==="open"?"#63E6BE":"#FFD166"}}>{c.status.toUpperCase()}</b></div>
 <p style={{color:"#98A5BC",fontSize:13}}>{c.contest_type.toUpperCase()} · {new Date(c.starts_at).toLocaleString()} · Up to {c.max_players} players/group</p>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><b style={{color:"#63E6BE"}}>Prize ₹{c.prize_pool}</b><button disabled={busy||c.status!=="open"} onClick={()=>onJoin(c.id)} style={{border:0,borderRadius:10,padding:"11px 16px",background:"#63E6BE",fontWeight:800,color:"#090D18"}}>{busy?"CONNECTING…":c.status==="open"?"JOIN CONTEST":"COMING SOON"}</button></div></article>)}</div>
 {error&&<p role="alert" style={{color:"#FF8297"}}>{error}</p>}<button onClick={onBack} disabled={busy} style={{marginTop:20,padding:10,borderRadius:10,background:"transparent",border:"1px solid #98A5BC55",color:"#F4F7FF"}}>BACK</button>
 </div></section>;
}