"use client";

import PageBuilderScreenContent from "../../../components/PageBuilderScreenContent";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { useGameEngine } from "./hooks/useGameEngine";
import { useGameControls } from "./hooks/useGameControls";
import { useArenaConnection } from "./hooks/useArenaConnection";
import GameArena from "./components/GameArena";
import GameHUD from "./components/GameHUD";
import MobileControls from "./components/MobileControls";
import FullscreenButton from "./components/FullscreenButton";
import OrientationGuard from "./components/OrientationGuard";
import GameOver from "./components/GameOver";
import ArenaContestLobby from "./components/ArenaContestLobby";
import { FOOD_DEFINITIONS } from "./config/gameConfig";
import type { Food, FoodType, GameState, Worm } from "./config/gameTypes";
import "./page.css";

export default function WormsArenaPage() {
  const router = useRouter();
  const [userId,setUserId]=useState<string|null>(null);
  const [playerName,setPlayerName]=useState("Player");
  const [authReady,setAuthReady]=useState(false);
  const [isMobile,setIsMobile]=useState(false);
  const [showContestHub,setShowContestHub]=useState(true);
  const directionRef=useRef<number|null>(null);
  const boostRef=useRef(false);

  useEffect(()=>{
    setIsMobile(window.matchMedia("(max-width: 900px), (pointer: coarse)").matches);
    async function loadUser(){
      try{
        const {data:{user},error}=await supabase.auth.getUser();
        if(error)throw error;
        if(user){
          setUserId(user.id);
          const {data:profile}=await supabase.from("profiles").select("username,full_name").eq("id",user.id).maybeSingle();
          setPlayerName(profile?.username||profile?.full_name||user.email?.split("@")[0]||"Player");
        }
      }catch(e){console.error("Worms Arena auth error:",e);}
      finally{setAuthReady(true);}
    }
    void loadUser();
  },[]);

  const {
    gameState,viewport,startGame,setDirection,setBoosting,pause,resume,
    applyAuthoritativeState,setAuthoritativeMode
  }=useGameEngine({userId,playerName,isMobile});

  const arena=useArenaConnection();
  const gameStateRef=useRef(gameState);
  useEffect(()=>{ gameStateRef.current=gameState; },[gameState]);

  useEffect(()=>{
    if(authReady&&viewport.width>0&&viewport.height>0&&!gameState)startGame();
  },[authReady,viewport.width,viewport.height,gameState,startGame]);

  useEffect(()=>{setAuthoritativeMode(true);},[setAuthoritativeMode]);

  const handleSnapshot=useCallback((snapshot:Record<string,unknown>)=>{
    const currentState=gameStateRef.current;
    if(!currentState)return;
    const sourcePlayers=Array.isArray(snapshot.players)?snapshot.players as Array<Record<string,unknown>>:[];
    const local=sourcePlayers.find(p=>String(p.userId)===userId);
    if(!local)return;
    const template=currentState.player;
    const toWorm=(p:Record<string,unknown>):Worm=>{
      const body=Array.isArray(p.body)?p.body as Array<{x:number;y:number}>:[];
      const segments=body.length?body.map(point=>({x:Number(point.x),y:Number(point.y)})):template.segments;
      return {...template,id:String(p.userId),userId:String(p.userId),name:String(p.username||"Player"),x:Number(p.x||0),y:Number(p.y||0),angle:Number(p.angle||0),targetAngle:Number(p.angle||0),alive:Boolean(p.alive),boosting:Boolean(p.boosting),score:Number(p.score||0),length:Math.max(10,segments.length),segments,kills:0};
    };
    const serverFoods=Array.isArray(snapshot.foods)?snapshot.foods as Array<Record<string,unknown>>:[];
    const foods:Food[]=serverFoods.map((f,index)=>{
      const type=String(f.type||"pellet") as FoodType;
      const def=FOOD_DEFINITIONS.find(item=>item.type===type)||FOOD_DEFINITIONS[FOOD_DEFINITIONS.length-1];
      return {id:String(f.id||index),type:def.type,x:Number(f.x||0),y:Number(f.y||0),radius:def.radius,points:Number(f.points??def.points),growth:def.growth,color:def.color,rotation:0,pulse:0};
    });
    const next:GameState={...gameState,status:"playing",gameOver:false,mode:"hourly_contest",arena:{width:5000,height:5000},player:toWorm(local),remotePlayers:sourcePlayers.filter(p=>String(p.userId)!==userId).map(toWorm),foods,camera:currentState.camera??{x:Number(local.x||0),y:Number(local.y||0),zoom:1,targetZoom:1},totalScore:Number(local.score||0),elapsedTime:currentState.elapsedTime,kills:Number(local.verifiedKills||0)};
    applyAuthoritativeState(next);
  },[userId,applyAuthoritativeState]);

  useEffect(()=>{
    if(arena.lastSnapshot)handleSnapshot(arena.lastSnapshot);
  },[arena.lastSnapshot,handleSnapshot]);

  useEffect(()=>{
    if(arena.status==="playing"&&arena.lastSnapshot)setShowContestHub(false);
  },[arena.status,arena.lastSnapshot]);

  useEffect(()=>{
    if(arena.gameOver&&gameState){
      const next:GameState={...gameState,status:"gameover",gameOver:true};
      applyAuthoritativeState(next);
    }
  },[arena.gameOver,gameState,applyAuthoritativeState]);

  const handleDirection=useCallback((angle:number|null)=>{
    directionRef.current=angle;
    setDirection(angle);
    if(angle!==null)arena.sendInput(angle,boostRef.current);
  },[setDirection,arena.sendInput]);

  const handleBoost=useCallback((boosting:boolean)=>{
    boostRef.current=boosting;
    setBoosting(boosting);
    const angle=directionRef.current??gameState?.player.angle??0;
    arena.sendInput(angle,boosting);
  },[setBoosting,arena.sendInput,gameState]);

  useGameControls({
    enabled:Boolean(!showContestHub&&arena.status==="playing"&&gameState?.status==="playing"&&!isMobile),
    onDirection:handleDirection,
    onBoost:handleBoost,
    onPause:()=>{ if(gameState?.status==="playing")pause(); else if(gameState?.status==="paused")resume(); }
  });

  if(!authReady||!gameState){
    return <main className="worms-loading"><div className="worms-loading-logo">♛</div><h1>THRONES</h1><p>Preparing Your Arena...</p><div className="worms-loading-bar"><span/></div></main>;
  }

  return <main className="thrones-worms-page">
    <PageBuilderScreenContent screen="snake" />
    <OrientationGuard/>
    <div className="worms-arena-wrapper">
      <GameArena gameState={gameState} width={viewport.width} height={viewport.height} remotePositions={arena.remotePositions}/>
    </div>
    {arena.status==="playing"&&gameState.status==="playing"&&!showContestHub&&<>
      <GameHUD gameState={gameState} onPause={pause}/>
      {isMobile&&<MobileControls onDirection={handleDirection} onBoost={handleBoost} joystickSide="left"/>}
      <FullscreenButton/>
    </>}
    {gameState.status==="gameover"&&!showContestHub&&<GameOver score={gameState.player.score} length={gameState.player.length} onExit={()=>router.push("/gaming")}/>}
    {showContestHub&&<ArenaContestLobby
      onBack={async()=>{try{await arena.leaveContest();router.push("/gaming");}catch{/* Keep the player in the Arena if the server refuses a safe leave. */}}}
      onJoin={(contestId)=>{setAuthoritativeMode(true);void arena.joinContest(contestId);}}
      busy={["connecting","authenticating","joining","leaving"].includes(arena.status)}
      error={arena.error}
      notice={arena.notice}
      countdown={arena.countdown}
    />}
    {!showContestHub&&arena.notice&&arena.status!=="playing"&&<div className="worms-multiplayer-notice"><strong>THRONES ARENA</strong><p>{arena.notice}</p></div>}
    {!showContestHub&&arena.error&&<div className="worms-sync-error" role="alert">{arena.error}</div>}
  </main>;
}