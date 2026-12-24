export type Food = {
  id: number;
  x: number;
  y: number;
  radius: number;
  value: number;
  color: string;
};

export type WormSegment = {
  x: number;
  y: number;
};

export type Worm = {
  x: number;
  y: number;
  angle: number;
  speed: number;
  radius: number;
  segments: WormSegment[];
  length: number;
};

export type GameState = {
  worm: Worm;
  foods: Food[];
  camera: {
    x: number;
    y: number;
  };
  score: number;
  gameOver: boolean;
  nextFoodId: number;
};