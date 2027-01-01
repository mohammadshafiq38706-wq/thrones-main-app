"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { supabase } from "../../../../lib/supabase";
import type { WormPlayerPosition } from "../multiplayer/multiplayerTypes";
const WS_URL=process.env.NEXT_PUBLIC_ARENA_SERVER_URL||"wss://thrones-arena-server.onrender.com";
type Message=Record<string,unknown>&{type:string};
export function useArenaConnection(){
 const socketRef=useRef<WebSocket|null>(null);
 const localPlayerIdRef=useRef<string|null>(null);
 const leaveResolverRef=useRef<{timer:number;resolve:()=>void;reject:(error:Error)=>void}|null>(null);
 const [status,setStatus]=useState("disconnected"),[error,setError]=useState(""),[notice,setNotice]=useState("Choose an available contest."),[countdown,setCountdown]=useState<number|null>(null),[remotePositions,setRemotePositions]=useState<WormPlayerPosition[]>([]),[lastSnapshot,setLastSnapshot]=useState<Message|null>(null),[gameOver,setGameOver]=useState<Message|null>(null),[localPlayerId,setLocalPlayerId]=useState<string|null>(null);
 const send=useCallback((data:Record<string,unknown>)=>{const ws=socketRef.current;if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));},[]);
 const disconnect=useCallback(()=>{const pending=leaveResolverRef.current;if(pending){window.clearTimeout(pending.timer);leaveResolverRef.current=null;pending.resolve();}const ws=socketRef.current;socketRef.current=null;if(ws&&ws.readyState<WebSocket.CLOSING)ws.close(1000,"Leaving Arena");setStatus("disconnected");setRemotePositions([]);setCountdown(null);},[]);
 const leaveContest=useCallback(()=>new Promise<void>((resolve,reject)=>{const ws=socketRef.current;if(!ws||ws.readyState!==WebSocket.OPEN){disconnect();resolve();return;}const timer=window.setTimeout(()=>{leaveResolverRef.current=null;disconnect();resolve();},1500);leaveResolverRef.current={timer,resolve,reject};setStatus("leaving");setNotice("Leaving your Arena waiting group…");ws.send(JSON.stringify({type:"LEAVE_CONTEST"}));}),[disconnect]);
 const joinContest=useCallback(async(contestId:string)=>{if(socketRef.current?.readyState===WebSocket.OPEN){try{await leaveContest();}catch(e){setError(e instanceof Error?e.message:"Unable to leave the current Arena group.");return;}}else{disconnect();}setError("");setStatus("connecting");setNotice("Connecting to THRONES Arena Server…");
  try{const {data:{session},error:authError}=await supabase.auth.getSession();if(authError)throw authError;if(!session?.access_token){
    setStatus("disconnected");
    setNotice("Login or create a free THRONES account to join this contest. You will return here after authentication.");
    const returnPath=window.location.pathname+window.location.search;
    window.location.assign(`/login?next=${encodeURIComponent(returnPath)}`);
    return;
   }
   const ws=new WebSocket(WS_URL);socketRef.current=ws;
   ws.onopen=()=>{if(socketRef.current!==ws)return;setStatus("authenticating");ws.send(JSON.stringify({type:"AUTH",accessToken:session.access_token}));};
   ws.onmessage=(event)=>{if(socketRef.current!==ws)return;let m:Message;try{m=JSON.parse(String(event.data)) as Message;}catch{return;}
    switch(m.type){
     case "AUTH_SUCCESS":{const p=m.player as Record<string,unknown>|undefined;const authenticatedId=String(p?.userId??"");localPlayerIdRef.current=authenticatedId;setLocalPlayerId(authenticatedId);setStatus("joining");ws.send(JSON.stringify({type:"JOIN_CONTEST",contestId}));break;}
     case "CONTEST_JOINED":{
      const waiting=Number(m.playersWaiting??1);
      const minimum=Number(m.minimumPlayers??2);
      setStatus("waiting");
      setNotice(`Contest joined · Group ${String(m.groupId??"assigned").slice(0,8)} · ${waiting}/${minimum} real players needed to start.`);
      break;
     }
     case "GROUP_WAITING":{
      const waiting=Number(m.playersWaiting??0);
      const minimum=Number(m.minimumPlayers??2);
      const maximum=Number(m.maxPlayers??50);
      setStatus("waiting");
      setNotice(waiting<minimum
       ? `Your group is ready · ${waiting}/${minimum} real players joined. Waiting for another player · Group capacity ${maximum}.`
       : `Your group is ready · ${waiting} real players joined. Match countdown is starting.`);
      break;
     }
     case "ALREADY_IN_GROUP":{
      const waiting=Number(m.playersWaiting??0);
      const groupStatus=String(m.groupStatus??"waiting");
      setStatus(groupStatus==="active"?"playing":groupStatus==="finished"?"finished":"waiting");
      setNotice(groupStatus==="active"
       ? "Your live contest match has been restored."
       : groupStatus==="finished"
        ? "Your group has finished. The server is saving the verified results."
        : waiting>0
         ? `Restored your contest group · ${waiting} real player(s) currently assigned.`
         : "Restoring your contest waiting room…");
      break;
     }
     case "MATCH_COUNTDOWN":setStatus("countdown");setCountdown(Number(m.seconds??0));setNotice("Match starts soon. Get ready!");break;
     case "MATCH_STARTED":setStatus("playing");setCountdown(null);setNotice("Match live — server-authoritative simulation.");break;
     case "MATCH_RESUMED":setStatus(m.status==="active"?"playing":"waiting");setNotice("Your previous session was restored.");break;
     case "GAME_SNAPSHOT":{setLastSnapshot(m);setStatus("playing");const ps=Array.isArray(m.players)?m.players as Array<Record<string,unknown>>:[];setRemotePositions(ps.filter(p=>String(p.userId)!==localPlayerIdRef.current).map(p=>({room_id:String(m.groupId??""),user_id:String(p.userId??""),x:Number(p.x??0),y:Number(p.y??0),direction_x:Math.cos(Number(p.angle??0)),direction_y:Math.sin(Number(p.angle??0)),alive:Boolean(p.alive),updated_at:new Date(Number(m.timestamp??Date.now())).toISOString()})));break;}
     case "GAME_OVER":setGameOver(m);setStatus("finished");setNotice("Result saved. Restart is locked until rewarded-ad verification is configured.");break;
     case "ATTEMPT_SAVE_PENDING":setNotice("Your score is being saved securely. Please wait.");break;
     case "MATCH_FINISHED":setNotice("Match finished. Saving verified results…");break;
     case "ARENA_GROUP_CLOSED":setStatus("finished");setNotice("Match results have been saved.");break;
     case "LEFT_CONTEST":{
      const pending=leaveResolverRef.current;
      if(pending){window.clearTimeout(pending.timer);leaveResolverRef.current=null;pending.resolve();}
      setStatus("disconnected");setNotice("You left the contest group. Your waiting-room seat has been released.");setRemotePositions([]);setCountdown(null);
      if(socketRef.current===ws){socketRef.current=null;ws.close(1000,"Left contest group");}
      break;
     }
     case "ERROR":{
      const message=String(m.message??"Arena request failed.");
      const pending=leaveResolverRef.current;
      if(pending){window.clearTimeout(pending.timer);leaveResolverRef.current=null;pending.reject(new Error(message));}
      setError(message);
      break;
     }
     case "AUTH_FAILED":setStatus("disconnected");setError(String(m.message??"Your session could not be verified. Please sign in again."));ws.close(1008,"Authentication failed");break;
     default:break;
    }};
   ws.onerror=()=>setError("Arena Server connection failed.");
   ws.onclose=()=>{if(socketRef.current===ws){socketRef.current=null;setStatus(s=>s==="finished"?s:"disconnected");}};
  }catch(e){setStatus("disconnected");setError(e instanceof Error?e.message:"Unable to join contest.");}
 },[disconnect,leaveContest]);
 const sendInput=useCallback((angle:number|null,boosting:boolean)=>{if(angle===null||!Number.isFinite(angle))return;send({type:"PLAYER_INPUT",angle,boosting});},[send]);
 useEffect(()=>{const timer=window.setInterval(()=>send({type:"PING",timestamp:Date.now()}),15000);return()=>window.clearInterval(timer);},[send]);
 useEffect(()=>()=>disconnect(),[disconnect]);
 return {status,error,notice,countdown,remotePositions,lastSnapshot,gameOver,localPlayerId,joinContest,leaveContest,sendInput,send,disconnect};
}