export interface Position {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  position: Position;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  name: string;
  symbol: string;
  color: string;
}

export interface Player extends Entity {
  level: number;
  xp: number;
  xpToNextLevel: number;
}

export interface Monster extends Entity {
  xpReward: number;
  type: 'goblin' | 'orc' | 'troll' | 'dragon';
}

export type CellType = 'floor' | 'wall' | 'stairs';

export interface Cell {
  type: CellType;
  explored: boolean;
  visible: boolean;
}

export interface GameState {
  player: Player;
  monsters: Monster[];
  grid: Cell[][];
  depth: number;
  gameOver: boolean;
  message: string;
  turn: number;
}
