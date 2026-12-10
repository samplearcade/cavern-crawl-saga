// Chest System - Rare treasure chests that can be traps (Mimics) or contain loot
import { Position } from './game';
import { ItemRarity } from './equipment';

export type ChestRarity = 'wooden' | 'iron' | 'golden' | 'legendary';

export interface ChestTemplate {
  rarity: ChestRarity;
  icon: string;
  mimicChance: number; // Percentage chance to be a mimic
  lootRarityBonus: number; // Bonus to item rarity rolls
  minDepth: number;
}

export interface Chest {
  id: string;
  position: Position;
  rarity: ChestRarity;
  icon: string;
  isMimic: boolean;
  opened: boolean;
  lootRarityBonus: number;
  isSecret?: boolean;
}

// Chest definitions by rarity
export const CHEST_TEMPLATES: ChestTemplate[] = [
  {
    rarity: 'wooden',
    icon: '📦',
    mimicChance: 10,
    lootRarityBonus: 0,
    minDepth: 1,
  },
  {
    rarity: 'iron',
    icon: '🗃️',
    mimicChance: 20,
    lootRarityBonus: 1,
    minDepth: 3,
  },
  {
    rarity: 'golden',
    icon: '✨',
    mimicChance: 30,
    lootRarityBonus: 2,
    minDepth: 6,
  },
  {
    rarity: 'legendary',
    icon: '👑',
    mimicChance: 40,
    lootRarityBonus: 3,
    minDepth: 10,
  },
];

// Chest rarity weights (how likely each type is to spawn)
export const CHEST_RARITY_WEIGHTS: Record<ChestRarity, number> = {
  wooden: 50,
  iron: 30,
  golden: 15,
  legendary: 5,
};

// Base chest spawn chance per floor (very rare)
export const CHEST_SPAWN_CHANCE = 8; // 8% chance per floor

// Rarity colors for display
export const CHEST_RARITY_COLORS: Record<ChestRarity, string> = {
  wooden: 'hsl(30, 50%, 45%)',
  iron: 'hsl(220, 15%, 55%)',
  golden: 'hsl(45, 100%, 55%)',
  legendary: 'hsl(280, 70%, 60%)',
};

// Mimic stats scale with depth
export const getMimicStats = (depth: number, chestRarity: ChestRarity) => {
  const rarityMultipliers: Record<ChestRarity, number> = {
    wooden: 1,
    iron: 1.3,
    golden: 1.6,
    legendary: 2,
  };
  
  const mult = rarityMultipliers[chestRarity];
  
  return {
    hp: Math.floor((15 + depth * 4) * mult),
    maxHp: Math.floor((15 + depth * 4) * mult),
    attack: Math.floor((4 + depth * 1.5) * mult),
    defense: Math.floor((2 + depth * 0.8) * mult),
    xpReward: Math.floor((15 + depth * 5) * mult),
  };
};
