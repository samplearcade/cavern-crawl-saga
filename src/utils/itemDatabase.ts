import { Equipment, EquipmentSlot, ItemRarity, Consumable, ConsumableType, InventoryItem } from '@/types/equipment';

interface ItemTemplate {
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  baseStats: {
    attack?: number;
    defense?: number;
    maxHp?: number;
  };
  baseXpValue: number;
  description: string;
  icon: string;
}

interface ConsumableTemplate {
  name: string;
  consumableType: ConsumableType;
  rarity: ItemRarity;
  baseEffectValue: number;
  baseXpValue: number;
  description: string;
  icon: string;
}

// Weapon templates
const WEAPONS: ItemTemplate[] = [
  // Common
  { name: 'Rusty Dagger', slot: 'weapon', rarity: 'common', baseStats: { attack: 1 }, baseXpValue: 5, description: 'A small worn dagger.', icon: '🗡️' },
  { name: 'Wooden Club', slot: 'weapon', rarity: 'common', baseStats: { attack: 1 }, baseXpValue: 5, description: 'A sturdy wooden club.', icon: '🪵' },
  { name: 'Sharpened Twig', slot: 'weapon', rarity: 'common', baseStats: { attack: 2 }, baseXpValue: 8, description: 'A pointy twig, perfect for a squirrel.', icon: '🌿' },
  // Uncommon
  { name: 'Iron Shortsword', slot: 'weapon', rarity: 'uncommon', baseStats: { attack: 3 }, baseXpValue: 15, description: 'A reliable iron blade.', icon: '⚔️' },
  { name: 'Acorn Slinger', slot: 'weapon', rarity: 'uncommon', baseStats: { attack: 2, maxHp: 3 }, baseXpValue: 18, description: 'Launches acorns at high velocity.', icon: '🥜' },
  { name: 'Bone Blade', slot: 'weapon', rarity: 'uncommon', baseStats: { attack: 4 }, baseXpValue: 20, description: 'Carved from monster bone.', icon: '🦴' },
  // Rare
  { name: 'Enchanted Rapier', slot: 'weapon', rarity: 'rare', baseStats: { attack: 5, defense: 1 }, baseXpValue: 40, description: 'A magically sharpened blade.', icon: '✨' },
  { name: 'Thunder Claw', slot: 'weapon', rarity: 'rare', baseStats: { attack: 6 }, baseXpValue: 45, description: 'Crackles with electric energy.', icon: '⚡' },
  { name: 'Crystal Fang', slot: 'weapon', rarity: 'rare', baseStats: { attack: 4, maxHp: 5 }, baseXpValue: 42, description: 'A fang made of pure crystal.', icon: '💎' },
  // Epic
  { name: 'Shadowbite', slot: 'weapon', rarity: 'epic', baseStats: { attack: 8, defense: 2 }, baseXpValue: 80, description: 'A blade that drinks shadows.', icon: '🌑' },
  { name: 'Dragon Claw', slot: 'weapon', rarity: 'epic', baseStats: { attack: 10 }, baseXpValue: 90, description: 'Forged from dragon talon.', icon: '🐲' },
  { name: 'Frostbite', slot: 'weapon', rarity: 'epic', baseStats: { attack: 7, defense: 1, maxHp: 5 }, baseXpValue: 85, description: 'Chills enemies to the bone.', icon: '❄️' },
  // Legendary
  { name: 'Nutcracker Supreme', slot: 'weapon', rarity: 'legendary', baseStats: { attack: 15, defense: 3 }, baseXpValue: 200, description: 'The legendary squirrel weapon.', icon: '👑' },
  { name: 'Void Reaper', slot: 'weapon', rarity: 'legendary', baseStats: { attack: 18 }, baseXpValue: 250, description: 'Cuts through reality itself.', icon: '🌀' },
];

// Armor templates
const ARMORS: ItemTemplate[] = [
  // Common
  { name: 'Leather Scraps', slot: 'armor', rarity: 'common', baseStats: { defense: 1 }, baseXpValue: 5, description: 'Bits of old leather.', icon: '🧥' },
  { name: 'Leaf Armor', slot: 'armor', rarity: 'common', baseStats: { defense: 1, maxHp: 2 }, baseXpValue: 6, description: 'Woven from sturdy leaves.', icon: '🍃' },
  { name: 'Bark Shield', slot: 'armor', rarity: 'common', baseStats: { defense: 2 }, baseXpValue: 8, description: 'A small piece of tree bark.', icon: '🪵' },
  // Uncommon
  { name: 'Chainmail Vest', slot: 'armor', rarity: 'uncommon', baseStats: { defense: 3, maxHp: 3 }, baseXpValue: 18, description: 'Linked metal rings.', icon: '🔗' },
  { name: 'Fur Coat', slot: 'armor', rarity: 'uncommon', baseStats: { defense: 2, maxHp: 8 }, baseXpValue: 20, description: 'Warm and protective.', icon: '🐻' },
  { name: 'Scale Armor', slot: 'armor', rarity: 'uncommon', baseStats: { defense: 4 }, baseXpValue: 22, description: 'Made from monster scales.', icon: '🐍' },
  // Rare
  { name: 'Mithril Coat', slot: 'armor', rarity: 'rare', baseStats: { defense: 5, maxHp: 5 }, baseXpValue: 45, description: 'Light as a feather.', icon: '⚪' },
  { name: 'Guardian Plate', slot: 'armor', rarity: 'rare', baseStats: { defense: 7 }, baseXpValue: 50, description: 'Heavy but protective.', icon: '🛡️' },
  { name: 'Blessed Tunic', slot: 'armor', rarity: 'rare', baseStats: { defense: 4, maxHp: 10 }, baseXpValue: 48, description: 'Blessed by forest spirits.', icon: '🌟' },
  // Epic
  { name: 'Dragonhide Armor', slot: 'armor', rarity: 'epic', baseStats: { defense: 8, maxHp: 10 }, baseXpValue: 90, description: 'Made from dragon scales.', icon: '🔥' },
  { name: 'Void Aegis', slot: 'armor', rarity: 'epic', baseStats: { defense: 10, attack: 2 }, baseXpValue: 95, description: 'Absorbs damage into nothing.', icon: '🕳️' },
  { name: 'Crystal Shell', slot: 'armor', rarity: 'epic', baseStats: { defense: 6, maxHp: 20 }, baseXpValue: 88, description: 'A shell of pure crystal.', icon: '💠' },
  // Legendary
  { name: 'Acorn Aegis', slot: 'armor', rarity: 'legendary', baseStats: { defense: 12, maxHp: 25, attack: 3 }, baseXpValue: 220, description: 'The ultimate squirrel defense.', icon: '🌰' },
  { name: 'Starforged Plate', slot: 'armor', rarity: 'legendary', baseStats: { defense: 15, maxHp: 15 }, baseXpValue: 250, description: 'Forged from fallen stars.', icon: '✴️' },
];

// Accessory templates
const ACCESSORIES: ItemTemplate[] = [
  // Common
  { name: 'Lucky Pebble', slot: 'accessory', rarity: 'common', baseStats: { maxHp: 3 }, baseXpValue: 5, description: 'A smooth lucky stone.', icon: '🪨' },
  { name: 'Simple Band', slot: 'accessory', rarity: 'common', baseStats: { attack: 1 }, baseXpValue: 5, description: 'A plain metal ring.', icon: '💍' },
  { name: 'Feather Charm', slot: 'accessory', rarity: 'common', baseStats: { defense: 1 }, baseXpValue: 5, description: 'A soft feather pendant.', icon: '🪶' },
  // Uncommon
  { name: 'Wolf Fang Necklace', slot: 'accessory', rarity: 'uncommon', baseStats: { attack: 2, maxHp: 3 }, baseXpValue: 18, description: 'Grants predator instincts.', icon: '🐺' },
  { name: 'Iron Bracelet', slot: 'accessory', rarity: 'uncommon', baseStats: { defense: 2, maxHp: 2 }, baseXpValue: 16, description: 'Heavy but sturdy.', icon: '⛓️' },
  { name: 'Glowing Acorn', slot: 'accessory', rarity: 'uncommon', baseStats: { maxHp: 8 }, baseXpValue: 18, description: 'A mystical glowing acorn.', icon: '✨' },
  // Rare
  { name: 'Ring of Might', slot: 'accessory', rarity: 'rare', baseStats: { attack: 4, defense: 1 }, baseXpValue: 42, description: 'Grants great strength.', icon: '💪' },
  { name: 'Amulet of Vitality', slot: 'accessory', rarity: 'rare', baseStats: { maxHp: 15, defense: 2 }, baseXpValue: 45, description: 'Pulses with life energy.', icon: '💚' },
  { name: 'Berserker Totem', slot: 'accessory', rarity: 'rare', baseStats: { attack: 5 }, baseXpValue: 44, description: 'Fills you with rage.', icon: '🔴' },
  // Epic
  { name: 'Dragon Eye Pendant', slot: 'accessory', rarity: 'epic', baseStats: { attack: 5, defense: 3, maxHp: 8 }, baseXpValue: 95, description: 'An eye from an ancient dragon.', icon: '👁️' },
  { name: 'Crown of Thorns', slot: 'accessory', rarity: 'epic', baseStats: { attack: 8, defense: 4 }, baseXpValue: 100, description: 'Power through pain.', icon: '🌹' },
  { name: 'Heart of the Forest', slot: 'accessory', rarity: 'epic', baseStats: { maxHp: 30, defense: 2 }, baseXpValue: 90, description: 'The forest essence.', icon: '🌲' },
  // Legendary
  { name: 'Squirrel King\'s Crown', slot: 'accessory', rarity: 'legendary', baseStats: { attack: 8, defense: 5, maxHp: 20 }, baseXpValue: 250, description: 'Crown of the legendary Squirrel King.', icon: '👑' },
  { name: 'Void Heart', slot: 'accessory', rarity: 'legendary', baseStats: { attack: 12, maxHp: 25 }, baseXpValue: 280, description: 'Beats with dark power.', icon: '🖤' },
];

const ALL_ITEMS = [...WEAPONS, ...ARMORS, ...ACCESSORIES];

// Consumable potion templates
const CONSUMABLES: ConsumableTemplate[] = [
  // Health potions
  { name: 'Minor Health Potion', consumableType: 'health_potion', rarity: 'common', baseEffectValue: 15, baseXpValue: 3, description: 'Restores a small amount of health.', icon: '🧪' },
  { name: 'Health Potion', consumableType: 'health_potion', rarity: 'uncommon', baseEffectValue: 30, baseXpValue: 8, description: 'Restores health.', icon: '❤️‍🩹' },
  { name: 'Greater Health Potion', consumableType: 'greater_health_potion', rarity: 'rare', baseEffectValue: 50, baseXpValue: 15, description: 'Restores a large amount of health.', icon: '💖' },
  { name: 'Supreme Health Potion', consumableType: 'greater_health_potion', rarity: 'epic', baseEffectValue: 80, baseXpValue: 25, description: 'Fully restores health.', icon: '💗' },
  // Mana potions
  { name: 'Minor Mana Potion', consumableType: 'mana_potion', rarity: 'common', baseEffectValue: 10, baseXpValue: 3, description: 'Restores a small amount of mana.', icon: '🔵' },
  { name: 'Mana Potion', consumableType: 'mana_potion', rarity: 'uncommon', baseEffectValue: 20, baseXpValue: 8, description: 'Restores mana.', icon: '💧' },
  { name: 'Greater Mana Potion', consumableType: 'greater_mana_potion', rarity: 'rare', baseEffectValue: 35, baseXpValue: 15, description: 'Restores a large amount of mana.', icon: '💎' },
  { name: 'Supreme Mana Potion', consumableType: 'greater_mana_potion', rarity: 'epic', baseEffectValue: 50, baseXpValue: 25, description: 'Fully restores mana.', icon: '🔮' },
];

// Rarity weights based on depth
const getRarityWeights = (depth: number): Record<ItemRarity, number> => {
  if (depth <= 2) {
    return { common: 80, uncommon: 18, rare: 2, epic: 0, legendary: 0 };
  } else if (depth <= 5) {
    return { common: 60, uncommon: 30, rare: 9, epic: 1, legendary: 0 };
  } else if (depth <= 10) {
    return { common: 40, uncommon: 35, rare: 20, epic: 5, legendary: 0 };
  } else if (depth <= 15) {
    return { common: 25, uncommon: 35, rare: 28, epic: 11, legendary: 1 };
  } else {
    return { common: 15, uncommon: 30, rare: 30, epic: 20, legendary: 5 };
  }
};

const RARITY_ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

const selectRarity = (depth: number, minimumRarity: ItemRarity = 'common'): ItemRarity => {
  const weights = getRarityWeights(depth);
  const minimumIndex = RARITY_ORDER.indexOf(minimumRarity);
  const allowed = RARITY_ORDER
    .filter(rarity => RARITY_ORDER.indexOf(rarity) >= minimumIndex && weights[rarity] > 0);

  if (allowed.length === 0) return minimumRarity;

  const total = allowed.reduce((sum, rarity) => sum + weights[rarity], 0);
  let roll = Math.random() * total;

  for (const rarity of allowed) {
    roll -= weights[rarity];
    if (roll <= 0) return rarity;
  }
  return allowed[allowed.length - 1];
};

let itemIdCounter = 0;

export const generateRandomItem = (
  depth: number,
  slot?: EquipmentSlot,
  minimumRarity?: ItemRarity,
): Equipment => {
  const rarity = selectRarity(depth, minimumRarity);
  
  // Filter by slot if specified, and by rarity
  const pool = ALL_ITEMS.filter(item => 
    item.rarity === rarity && 
    (slot ? item.slot === slot : true)
  );
  
  // If no items match, fall back to any item of that rarity
  const finalPool = pool.length > 0 ? pool : ALL_ITEMS.filter(item => item.rarity === rarity);
  
  const template = finalPool[Math.floor(Math.random() * finalPool.length)];
  
  // Apply depth scaling to stats (small bonus)
  const depthBonus = Math.floor(depth / 5);
  const stats = { ...template.baseStats };
  if (stats.attack) stats.attack += depthBonus;
  if (stats.defense) stats.defense += Math.floor(depthBonus / 2);
  if (stats.maxHp) stats.maxHp += depthBonus * 2;
  
  // Scale XP value with depth
  const xpValue = Math.floor(template.baseXpValue * (1 + depth * 0.1));
  
  return {
    id: `item-${++itemIdCounter}-${Date.now()}`,
    type: 'equipment',
    name: template.name,
    slot: template.slot,
    rarity: template.rarity,
    stats,
    xpValue,
    description: template.description,
    icon: template.icon,
  };
};

export const generateConsumable = (depth: number): Consumable => {
  const rarity = selectRarity(depth);
  
  // Filter consumables by rarity (no legendary consumables)
  const pool = CONSUMABLES.filter(c => c.rarity === rarity);
  const finalPool = pool.length > 0 ? pool : CONSUMABLES.filter(c => c.rarity === 'common');
  
  const template = finalPool[Math.floor(Math.random() * finalPool.length)];
  
  // Scale effect value slightly with depth
  const depthBonus = Math.floor(depth / 3);
  const effectValue = template.baseEffectValue + depthBonus;
  
  // Scale XP value with depth
  const xpValue = Math.floor(template.baseXpValue * (1 + depth * 0.1));
  
  return {
    id: `consumable-${++itemIdCounter}-${Date.now()}`,
    type: 'consumable',
    name: template.name,
    consumableType: template.consumableType,
    rarity: template.rarity,
    effectValue,
    xpValue,
    description: template.description,
    icon: template.icon,
  };
};

export const generateItemDrop = (depth: number, isBoss: boolean = false): InventoryItem | null => {
  // Drop chance increases with depth, bosses always drop
  const baseDropChance = isBoss ? 1 : 0.15 + (depth * 0.02);
  
  if (Math.random() > baseDropChance) return null;
  
  // 30% chance for consumable, 70% for equipment
  if (Math.random() < 0.30) {
    return generateConsumable(depth);
  }
  
  return generateRandomItem(depth);
};
