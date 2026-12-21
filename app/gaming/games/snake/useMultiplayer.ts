"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Cell = { x: number; y: number };

export type RemotePlayer = {
  id: string;
  name: string;
  score: number;
  snake: Cell[];
};

const SERVER_URL = process.env.NEXT_PUBLIC_SNAKE_WS ?? "ws://localhost:8080";

export function useMultiplayer(name: string) {
  const [players, setPlayers] = useState<RemotePlayer[]>([]);
  const [food, setFood] = useState<Cell[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [dead, setDead] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const ws = new WebSocket(SERVER_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(JSON.stringify({ type: "join", name }));
    };

    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === "welcome") setMyId(msg.id);
      if (msg.type === "tick") {
        setPlayers(msg.players ?? []);
        setFood(msg.food ?? []);
      }
      if (msg.type === "died") setDead(true);
    };

    ws.onclose = () => setConnected(false);

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [name]);

  const sendState = useCallback((score: number, snake: Cell[]) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "state", score, snake }));
    }
  }, []);

  // Local game khatam hui (wall ya apni body se takraya)
  const reportDeath = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "dead" }));
    }
  }, []);

  const respawn = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "respawn" }));
    }
    setDead(false);
  }, []);

  return {
    players,
    food,
    myId,
    connected,
    dead,
    sendState,
    reportDeath,
    respawn,
  };
}