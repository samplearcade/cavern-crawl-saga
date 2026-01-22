export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type ConsumableType = 'health_potion' | 'mana_potion' | 'greater_health_potion' | 'greater_mana_potion';

export interface EquipmentStats {
  attack?: number;
  defense?: number;
  maxHp?: number;
}

// Base item interface
export interface BaseItem {
  id: string;
  name: string;
  rarity: ItemRarity;
  xpValue: number;
  description: string;
  icon: string;
}

// Equipment that can be equipped
export interface Equipment extends BaseItem {
  type: 'equipment';
  slot: EquipmentSlot;
  stats: EquipmentStats;
}

// Consumable items like potions
export interface Consumable extends BaseItem {
  type: 'consumable';
  consumableType: ConsumableType;
  effectValue: number; // Amount to heal/restore
}

// Union type for any inventory item
export type InventoryItem = Equipment | Consumable;

// Type guards
export const isEquipment = (item: InventoryItem): item is Equipment => item.type === 'equipment';
export const isConsumable = (item: InventoryItem): item is Consumable => item.type === 'consumable';

export interface PlayerEquipment {
  weapon: Equipment | null;
  armor: Equipment | null;
  accessory: Equipment | null;
}

export interface Inventory {
  items: InventoryItem[];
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
