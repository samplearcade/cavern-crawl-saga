export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface EquipmentStats {
  attack?: number;
  defense?: number;
  maxHp?: number;
}

export interface Equipment {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  stats: EquipmentStats;
  xpValue: number; // XP gained when discarding
  description: string;
  icon: string;
}

export interface PlayerEquipment {
  weapon: Equipment | null;
  armor: Equipment | null;
  accessory: Equipment | null;
}

export interface Inventory {
  items: Equipment[];
  maxSlots: number;
}

// Rarity colors for display
export const RARITY_COLORS: Record<ItemRarity, string> = {
  common: 'hsl(0, 0%, 60%)',
  uncommon: 'hsl(120, 50%, 50%)',
  rare: 'hsl(220, 70%, 60%)',
  epic: 'hsl(280, 70%, 60%)',
  legendary: 'hsl(45, 90%, 55%)',
};

export const RARITY_BG_CLASSES: Record<ItemRarity, string> = {
  common: 'bg-gray-500/20 border-gray-400',
  uncommon: 'bg-green-500/20 border-green-400',
  rare: 'bg-blue-500/20 border-blue-400',
  epic: 'bg-purple-500/20 border-purple-400',
  legendary: 'bg-yellow-500/20 border-yellow-400',
};
