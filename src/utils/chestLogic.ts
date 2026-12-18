// Chest spawning and interaction logic
import { Position, Cell, Monster } from '@/types/game';
import { InventoryItem, ItemRarity } from '@/types/equipment';
import { 
  Chest, 
  ChestRarity, 
  CHEST_TEMPLATES, 
  CHEST_RARITY_WEIGHTS,
  CHEST_SPAWN_CHANCE,
  getMimicStats,
} from '@/types/chest';
import { generateRandomItem, generateConsumable } from './itemDatabase';

// Generate unique chest ID
const generateChestId = (): string => {
  return `chest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Select chest rarity based on depth
const selectChestRarity = (depth: number): ChestRarity => {
  // Filter templates available at this depth
  const available = CHEST_TEMPLATES.filter(t => depth >= t.minDepth);
  if (available.length === 0) return 'wooden';
  
  // Calculate weights for available rarities
  let totalWeight = 0;
  const weightedOptions: { rarity: ChestRarity; weight: number }[] = [];
  
  available.forEach(template => {
    const weight = CHEST_RARITY_WEIGHTS[template.rarity];
    totalWeight += weight;
    weightedOptions.push({ rarity: template.rarity, weight });
  });
  
  // Roll for rarity
  let roll = Math.random() * totalWeight;
  for (const option of weightedOptions) {
    roll -= option.weight;
    if (roll <= 0) return option.rarity;
  }
  
  return 'wooden';
};

// Find spawn position for chest (far from player spawn)
const findChestSpawnPosition = (grid: Cell[][], playerSpawn: Position): Position | null => {
  const validPositions: Position[] = [];
  
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const cell = grid[y][x];
      if (cell.type === 'floor' && !cell.isSecretRoom) {
        // Must be at least 10 tiles away from player spawn
        const dist = Math.abs(x - playerSpawn.x) + Math.abs(y - playerSpawn.y);
        if (dist >= 10) {
          validPositions.push({ x, y });
        }
      }
    }
  }
  
  if (validPositions.length === 0) return null;
  return validPositions[Math.floor(Math.random() * validPositions.length)];
};

// Generate a chest for a floor
export const generateChest = (
  depth: number, 
  grid: Cell[][], 
  playerSpawn: Position
): Chest | null => {
  // Roll for spawn chance
  if (Math.random() * 100 > CHEST_SPAWN_CHANCE) {
    return null;
  }
  
  // Don't spawn on surface
  if (depth === 0) return null;
  
  // Select rarity
  const rarity = selectChestRarity(depth);
  const template = CHEST_TEMPLATES.find(t => t.rarity === rarity);
  if (!template) return null;
  
  // Find spawn position
  const position = findChestSpawnPosition(grid, playerSpawn);
  if (!position) return null;
  
  // Determine if mimic (higher rarity = higher mimic chance)
  const isMimic = Math.random() * 100 < template.mimicChance;
  
  return {
    id: generateChestId(),
    position,
    rarity,
    icon: template.icon,
    isMimic,
    opened: false,
    lootRarityBonus: template.lootRarityBonus,
  };
};

// Every hidden room has a real chest with guaranteed rare-or-better equipment.
// Boss floors upgrade the chest to golden or legendary, never a lower tier.
export const generateSecretChest = (position: Position, isBossFloor: boolean = false): Chest => {
  const rarity: ChestRarity = isBossFloor && Math.random() < 0.25 ? 'legendary' : 'golden';
  return {
    id: `secret_${generateChestId()}`,
    position: { ...position },
    rarity,
    icon: rarity === 'legendary' ? '👑' : '✨',
    isMimic: false,
    opened: false,
    lootRarityBonus: 3,
    isSecret: true,
  };
};

// Create a mimic monster from a chest
export const createMimicFromChest = (chest: Chest, depth: number): Monster => {
  const stats = getMimicStats(depth, chest.rarity);
  
  const mimicNames: Record<ChestRarity, string> = {
    wooden: 'Mimic',
    iron: 'Iron Mimic',
    golden: 'Golden Mimic',
    legendary: 'Ancient Mimic',
  };
  
  return {
    id: `mimic_${chest.id}`,
    position: { ...chest.position },
    hp: stats.hp,
    maxHp: stats.maxHp,
    attack: stats.attack,
    defense: stats.defense,
    xpReward: stats.xpReward,
    name: mimicNames[chest.rarity],
    symbol: '👄', // Mimic symbol - teeth!
    color: 'hsl(0, 70%, 50%)',
    type: 'boss', // Treat as mini-boss for combat purposes
    isBoss: false, // But not a floor boss
  };
};

// Generate loot from a chest based on rarity
export const generateChestLoot = (chest: Chest, depth: number): InventoryItem[] => {
  if (chest.isSecret) {
    return [generateRandomItem(depth + chest.lootRarityBonus * 3, undefined, 'rare')];
  }
  const loot: InventoryItem[] = [];
  
  // Effective depth for item generation (boosted by chest rarity)
  const effectiveDepth = depth + chest.lootRarityBonus * 3;
  
  // Number of items based on chest rarity
  const itemCounts: Record<ChestRarity, { min: number; max: number }> = {
    wooden: { min: 1, max: 2 },
    iron: { min: 1, max: 3 },
    golden: { min: 2, max: 4 },
    legendary: { min: 3, max: 5 },
  };
  
  const counts = itemCounts[chest.rarity];
  const numItems = counts.min + Math.floor(Math.random() * (counts.max - counts.min + 1));
  
  for (let i = 0; i < numItems; i++) {
    // 70% equipment, 30% consumable
    if (Math.random() < 0.7) {
      loot.push(generateRandomItem(effectiveDepth));
    } else {
      loot.push(generateConsumable(effectiveDepth));
    }
  }
  
  return loot;
};

// Check if a position has a chest
export const getChestAtPosition = (
  position: Position, 
  chests: Chest[]
): Chest | undefined => {
  return chests.find(
    c => c.position.x === position.x && c.position.y === position.y && !c.opened
  );
};

// Get chest rarity display name
export const getChestRarityName = (rarity: ChestRarity): string => {
  const names: Record<ChestRarity, string> = {
    wooden: 'Wooden Chest',
    iron: 'Iron Chest',
    golden: 'Golden Chest',
    legendary: 'Legendary Chest',
  };
  return names[rarity];
};
