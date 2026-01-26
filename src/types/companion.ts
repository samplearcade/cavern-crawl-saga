// Forest Companion System
// Small creatures the squirrel can rescue during runs that provide passive bonuses

import { Position } from './game';

export type CompanionType = 
  | 'field_mouse'      // Attack bonus
  | 'bluebird'         // Speed/dodge bonus  
  | 'firefly'          // Vision bonus
  | 'hedgehog'         // Defense bonus
  | 'beetle'           // Item find bonus
  | 'rabbit'           // HP regen
  | 'owl'              // Magic bonus
  | 'butterfly';       // XP bonus

export type CompanionRarity = 'common' | 'uncommon' | 'rare';

export interface CompanionAbility {
  type: 'stat_boost' | 'passive' | 'on_kill' | 'on_damage';
  stat?: 'attack' | 'defense' | 'maxHp' | 'magic' | 'xpBonus' | 'itemFind' | 'dodge' | 'vision';
  value: number;
  description: string;
}

export interface CompanionTemplate {
  type: CompanionType;
  name: string;
  icon: string;
  rarity: CompanionRarity;
  ability: CompanionAbility;
  rescueMessage: string;
  flavorText: string;
  minDepth: number; // Minimum depth to appear
}

export interface Companion {
  id: string;
  type: CompanionType;
  name: string;
  icon: string;
  rarity: CompanionRarity;
  ability: CompanionAbility;
  rescuedAtDepth: number;
}

export interface RescuableCompanion {
  id: string;
  position: Position;
  template: CompanionTemplate;
  rescued: boolean;
}

// Companion definitions - forest creatures with unique abilities
export const COMPANION_TEMPLATES: CompanionTemplate[] = [
  {
    type: 'field_mouse',
    name: 'Field Mouse',
    icon: '🐭',
    rarity: 'common',
    ability: {
      type: 'stat_boost',
      stat: 'attack',
      value: 2,
      description: '+2 Attack',
    },
    rescueMessage: 'The grateful mouse joins your adventure!',
    flavorText: 'Small but fierce, with surprisingly sharp teeth.',
    minDepth: 1,
  },
  {
    type: 'hedgehog',
    name: 'Hedgehog',
    icon: '🦔',
    rarity: 'common',
    ability: {
      type: 'stat_boost',
      stat: 'defense',
      value: 2,
      description: '+2 Defense',
    },
    rescueMessage: 'The hedgehog curls up gratefully!',
    flavorText: 'Its spines provide extra protection for the party.',
    minDepth: 1,
  },
  {
    type: 'firefly',
    name: 'Firefly',
    icon: '✨',
    rarity: 'common',
    ability: {
      type: 'stat_boost',
      stat: 'vision',
      value: 1,
      description: '+1 Vision Range',
    },
    rescueMessage: 'The firefly\'s gentle glow illuminates your path!',
    flavorText: 'A tiny beacon in the darkness of the caves.',
    minDepth: 1,
  },
  {
    type: 'bluebird',
    name: 'Bluebird',
    icon: '🐦',
    rarity: 'uncommon',
    ability: {
      type: 'stat_boost',
      stat: 'dodge',
      value: 10,
      description: '+10% Dodge Chance',
    },
    rescueMessage: 'The bluebird flutters happily around you!',
    flavorText: 'Its keen eyes help you anticipate danger.',
    minDepth: 3,
  },
  {
    type: 'beetle',
    name: 'Fortune Beetle',
    icon: '🪲',
    rarity: 'uncommon',
    ability: {
      type: 'stat_boost',
      stat: 'itemFind',
      value: 15,
      description: '+15% Item Drop Rate',
    },
    rescueMessage: 'The shiny beetle brings you luck!',
    flavorText: 'Legends say these beetles can smell treasure.',
    minDepth: 3,
  },
  {
    type: 'rabbit',
    name: 'Lucky Rabbit',
    icon: '🐰',
    rarity: 'uncommon',
    ability: {
      type: 'passive',
      stat: 'maxHp',
      value: 5,
      description: '+5 Max HP',
    },
    rescueMessage: 'The rabbit hops along beside you!',
    flavorText: 'Its lucky foot is attached to the rest of it.',
    minDepth: 2,
  },
  {
    type: 'butterfly',
    name: 'Spirit Butterfly',
    icon: '🦋',
    rarity: 'rare',
    ability: {
      type: 'stat_boost',
      stat: 'xpBonus',
      value: 15,
      description: '+15% XP Gain',
    },
    rescueMessage: 'The ethereal butterfly grants you wisdom!',
    flavorText: 'Some say it carries the memories of fallen adventurers.',
    minDepth: 5,
  },
  {
    type: 'owl',
    name: 'Mystic Owlet',
    icon: '🦉',
    rarity: 'rare',
    ability: {
      type: 'stat_boost',
      stat: 'magic',
      value: 3,
      description: '+3 Magic Power',
    },
    rescueMessage: 'The owlet hoots approvingly and perches on your shoulder!',
    flavorText: 'Its eyes glow with arcane knowledge.',
    minDepth: 5,
  },
];

// Rarity spawn weights
export const COMPANION_RARITY_WEIGHTS: Record<CompanionRarity, number> = {
  common: 60,
  uncommon: 30,
  rare: 10,
};

// Max companions player can have at once
export const MAX_COMPANIONS = 3;

// Chance for a companion to spawn on a floor (percentage)
export const COMPANION_SPAWN_CHANCE = 25;

// Rarity colors for display
export const COMPANION_RARITY_COLORS: Record<CompanionRarity, string> = {
  common: 'hsl(0, 0%, 70%)',
  uncommon: 'hsl(140, 60%, 55%)',
  rare: 'hsl(45, 100%, 60%)',
};

export const COMPANION_RARITY_BG: Record<CompanionRarity, string> = {
  common: 'bg-gray-500/20 border-gray-400',
  uncommon: 'bg-green-500/20 border-green-400',
  rare: 'bg-yellow-500/20 border-yellow-400',
};
