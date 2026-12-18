import { Equipment, PlayerEquipment, Inventory } from './equipment';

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

export type Direction = 'up' | 'down' | 'left' | 'right' | 'up-left' | 'up-right' | 'down-left' | 'down-right';

export interface Player extends Entity {
  level: number;
  xp: number;
  xpToNextLevel: number;
  direction: Direction;
  statPoints: number;
  equipment: PlayerEquipment;
  inventory: Inventory;
  // Base stats (without equipment)
  baseAttack: number;
  baseDefense: number;
  baseMaxHp: number;
  // Magic system
  mana: number;
  maxMana: number;
  baseMagic: number;
}

export interface Monster extends Entity {
  xpReward: number;
  type: 'goblin' | 'orc' | 'troll' | 'dragon' | 'boss';
  isBoss?: boolean;
  bossType?: 'crystal_guardian' | 'fungal_overmind' | 'cave_wyrm' | 'abyssal_horror' | 'void_tyrant';
}

export type CellType = 'floor' | 'wall' | 'stairs' | 'grass' | 'nest' | 'nest_wall' | 'cave_wall' | 'cave_entrance' | 'foliage';

export interface Cell {
  type: CellType;
  explored: boolean;
  visible: boolean;
  isSecretWall?: boolean; // The one ordinary-looking block that opens the room
  isSecretRoom?: boolean; // Always omitted from the minimap
  secretRevealed?: boolean;
  secretLocked?: boolean; // Boss-floor entrance sealed after the boss dies
}

export interface SecretRoom {
  entrance: Position;
  floorPositions: Position[];
  wallPositions: Position[];
  chestPosition: Position;
  revealed: boolean;
  locked: boolean;
  wallType: Extract<CellType, 'wall' | 'nest_wall'>;
  floorType: Extract<CellType, 'floor' | 'nest'>;
}

export interface GameState {
  player: Player;
  monsters: Monster[];
  grid: Cell[][];
  depth: number;
  gameOver: boolean;
  message: string;
  turn: number;
  initialMonsterCount: number;
  floorCleared: boolean;
  hiddenStairPos?: Position; // Stairs hidden until boss is defeated on boss floors
  secretRoom: SecretRoom;
}
