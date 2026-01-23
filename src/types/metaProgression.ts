// Soul Acorns Meta-Progression System
// Inspired by Hades (Darkness), Dead Cells (Cells), and Rogue Legacy (Gold)

export interface MetaUpgrade {
  id: string;
  name: string;
  description: string;
  icon: string;
  maxLevel: number;
  currentLevel: number;
  baseCost: number;
  costMultiplier: number; // Cost increases per level
  effect: (level: number) => number; // Returns the bonus value for this level
  category: 'stats' | 'survival' | 'combat' | 'loot';
}

export interface RunStats {
  depthReached: number;
  monstersKilled: number;
  bossesKilled: number;
  floorsCleared: number;
  damageDealt: number;
  damageTaken: number;
  itemsCollected: number;
  turnsPlayed: number;
  xpEarned: number;
}

export interface MetaProgression {
  soulAcorns: number;
  totalAcornsEarned: number;
  totalRuns: number;
  bestDepth: number;
  totalMonstersKilled: number;
  upgrades: Record<string, number>; // upgradeId -> currentLevel
  unlockedTips: string[]; // Tips revealed after deaths
}

// Default starting state for new players
export const DEFAULT_META_PROGRESSION: MetaProgression = {
  soulAcorns: 0,
  totalAcornsEarned: 0,
  totalRuns: 0,
  bestDepth: 0,
  totalMonstersKilled: 0,
  upgrades: {},
  unlockedTips: [],
};

// Available upgrades - inspired by Hades' Mirror of Night
export const META_UPGRADES: MetaUpgrade[] = [
  // STATS CATEGORY
  {
    id: 'heartier_acorns',
    name: 'Heartier Acorns',
    description: '+3 Max HP per level',
    icon: '❤️',
    maxLevel: 10,
    currentLevel: 0,
    baseCost: 10,
    costMultiplier: 1.5,
    effect: (level) => level * 3,
    category: 'stats',
  },
  {
    id: 'sharper_claws',
    name: 'Sharper Claws',
    description: '+1 Attack per level',
    icon: '⚔️',
    maxLevel: 8,
    currentLevel: 0,
    baseCost: 15,
    costMultiplier: 1.6,
    effect: (level) => level,
    category: 'stats',
  },
  {
    id: 'thicker_fur',
    name: 'Thicker Fur',
    description: '+1 Defense per level',
    icon: '🛡️',
    maxLevel: 8,
    currentLevel: 0,
    baseCost: 15,
    costMultiplier: 1.6,
    effect: (level) => level,
    category: 'stats',
  },
  {
    id: 'mystic_tail',
    name: 'Mystic Tail',
    description: '+5 Max Mana and +2 Magic per level',
    icon: '✨',
    maxLevel: 6,
    currentLevel: 0,
    baseCost: 20,
    costMultiplier: 1.7,
    effect: (level) => level * 2, // Magic bonus
    category: 'stats',
  },
  
  // SURVIVAL CATEGORY
  {
    id: 'second_wind',
    name: 'Second Wind',
    description: 'Start with a Minor Health Potion per level',
    icon: '🧪',
    maxLevel: 3,
    currentLevel: 0,
    baseCost: 25,
    costMultiplier: 2.0,
    effect: (level) => level,
    category: 'survival',
  },
  {
    id: 'potion_mastery',
    name: 'Potion Mastery',
    description: '+15% potion effectiveness per level',
    icon: '💊',
    maxLevel: 5,
    currentLevel: 0,
    baseCost: 20,
    costMultiplier: 1.8,
    effect: (level) => level * 0.15,
    category: 'survival',
  },
  {
    id: 'deeper_pockets',
    name: 'Deeper Pockets',
    description: '+2 inventory slots per level',
    icon: '🎒',
    maxLevel: 5,
    currentLevel: 0,
    baseCost: 30,
    costMultiplier: 1.5,
    effect: (level) => level * 2,
    category: 'survival',
  },
  
  // COMBAT CATEGORY
  {
    id: 'battle_wisdom',
    name: 'Battle Wisdom',
    description: '+10% XP gain per level',
    icon: '📚',
    maxLevel: 5,
    currentLevel: 0,
    baseCost: 25,
    costMultiplier: 1.7,
    effect: (level) => level * 0.10,
    category: 'combat',
  },
  {
    id: 'critical_eye',
    name: 'Critical Eye',
    description: '+5% critical hit chance per level',
    icon: '🎯',
    maxLevel: 4,
    currentLevel: 0,
    baseCost: 35,
    costMultiplier: 2.0,
    effect: (level) => level * 0.05,
    category: 'combat',
  },
  
  // LOOT CATEGORY
  {
    id: 'lucky_forager',
    name: 'Lucky Forager',
    description: '+8% item drop chance per level',
    icon: '🍀',
    maxLevel: 5,
    currentLevel: 0,
    baseCost: 20,
    costMultiplier: 1.6,
    effect: (level) => level * 0.08,
    category: 'loot',
  },
  {
    id: 'acorn_magnet',
    name: 'Acorn Magnet',
    description: '+10% Soul Acorns earned per level',
    icon: '🧲',
    maxLevel: 5,
    currentLevel: 0,
    baseCost: 40,
    costMultiplier: 2.0,
    effect: (level) => level * 0.10,
    category: 'loot',
  },
];

// Death tips that get unlocked as you play more
export const DEATH_TIPS: string[] = [
  "Each death makes you stronger. Spend your Soul Acorns wisely!",
  "Bosses appear every 5 floors. Prepare yourself!",
  "Equipment dropped by monsters can make or break a run.",
  "Magic spells cost mana but deal guaranteed damage.",
  "Clearing all monsters on a floor grants bonus XP.",
  "Potions can save your life in desperate moments.",
  "The deeper you go, the more Soul Acorns you'll earn.",
  "Investing in defense early can extend your runs significantly.",
  "Boss floors hide their stairs until the boss is defeated.",
  "A balanced build often outperforms min-maxing.",
];
