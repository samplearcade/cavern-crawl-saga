// Companion spawning, rescue, and bonus calculation logic

import { 
  Companion, 
  RescuableCompanion, 
  CompanionTemplate,
  COMPANION_TEMPLATES,
  COMPANION_RARITY_WEIGHTS,
  COMPANION_SPAWN_CHANCE,
  MAX_COMPANIONS,
  CompanionRarity,
} from '@/types/companion';
import { Cell, Position, Player } from '@/types/game';

// Generate a unique ID for companions
const generateCompanionId = (): string => {
  return `companion_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Select a random companion template based on depth and rarity weights
const selectCompanionTemplate = (depth: number): CompanionTemplate | null => {
  // Filter templates by minimum depth requirement
  const availableTemplates = COMPANION_TEMPLATES.filter(t => depth >= t.minDepth);
  
  if (availableTemplates.length === 0) return null;
  
  // Calculate total weight for available rarities
  const rarityTotals: Record<CompanionRarity, CompanionTemplate[]> = {
    common: [],
    uncommon: [],
    rare: [],
  };
  
  availableTemplates.forEach(t => {
    rarityTotals[t.rarity].push(t);
  });
  
  // Calculate weighted random selection
  let totalWeight = 0;
  const rarities: CompanionRarity[] = ['common', 'uncommon', 'rare'];
  
  rarities.forEach(rarity => {
    if (rarityTotals[rarity].length > 0) {
      totalWeight += COMPANION_RARITY_WEIGHTS[rarity];
    }
  });
  
  if (totalWeight === 0) return null;
  
  // Roll for rarity
  let roll = Math.random() * totalWeight;
  let selectedRarity: CompanionRarity = 'common';
  
  for (const rarity of rarities) {
    if (rarityTotals[rarity].length > 0) {
      roll -= COMPANION_RARITY_WEIGHTS[rarity];
      if (roll <= 0) {
        selectedRarity = rarity;
        break;
      }
    }
  }
  
  // Pick random template from selected rarity
  const templates = rarityTotals[selectedRarity];
  if (templates.length === 0) {
    // Fallback to any available template
    return availableTemplates[Math.floor(Math.random() * availableTemplates.length)];
  }
  
  return templates[Math.floor(Math.random() * templates.length)];
};

// Find a valid spawn position for companion (floor tile, not near player spawn)
const findCompanionSpawnPosition = (grid: Cell[][], playerSpawn: Position): Position | null => {
  const validPositions: Position[] = [];
  
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const cell = grid[y][x];
      if (cell.type === 'floor') {
        // Must be at least 8 tiles away from player spawn
        const dist = Math.abs(x - playerSpawn.x) + Math.abs(y - playerSpawn.y);
        if (dist >= 8) {
          validPositions.push({ x, y });
        }
      }
    }
  }
  
  if (validPositions.length === 0) return null;
  
  return validPositions[Math.floor(Math.random() * validPositions.length)];
};

// Generate a rescuable companion for a floor
export const generateRescuableCompanion = (
  depth: number, 
  grid: Cell[][], 
  playerSpawn: Position
): RescuableCompanion | null => {
  // Roll for spawn chance
  if (Math.random() * 100 > COMPANION_SPAWN_CHANCE) {
    return null;
  }
  
  // Don't spawn on surface
  if (depth === 0) return null;
  
  // Select a template
  const template = selectCompanionTemplate(depth);
  if (!template) return null;
  
  // Find spawn position
  const position = findCompanionSpawnPosition(grid, playerSpawn);
  if (!position) return null;
  
  return {
    id: generateCompanionId(),
    position,
    template,
    rescued: false,
  };
};

// Rescue a companion (convert RescuableCompanion to Companion)
export const rescueCompanion = (
  rescuable: RescuableCompanion, 
  depth: number
): Companion => {
  return {
    id: rescuable.id,
    type: rescuable.template.type,
    name: rescuable.template.name,
    icon: rescuable.template.icon,
    rarity: rescuable.template.rarity,
    ability: rescuable.template.ability,
    rescuedAtDepth: depth,
  };
};

// Check if player can rescue more companions
export const canRescueCompanion = (currentCompanions: Companion[]): boolean => {
  return currentCompanions.length < MAX_COMPANIONS;
};

// Calculate total bonuses from all companions
export interface CompanionBonuses {
  attack: number;
  defense: number;
  maxHp: number;
  magic: number;
  xpBonus: number;       // Percentage (e.g., 15 = 15%)
  itemFind: number;      // Percentage
  dodge: number;         // Percentage
  vision: number;        // Additional vision range
}

export const calculateCompanionBonuses = (companions: Companion[]): CompanionBonuses => {
  const bonuses: CompanionBonuses = {
    attack: 0,
    defense: 0,
    maxHp: 0,
    magic: 0,
    xpBonus: 0,
    itemFind: 0,
    dodge: 0,
    vision: 0,
  };
  
  companions.forEach(companion => {
    const ability = companion.ability;
    if (ability.stat && ability.stat in bonuses) {
      bonuses[ability.stat as keyof CompanionBonuses] += ability.value;
    }
  });
  
  return bonuses;
};

// Apply companion stat bonuses to player (for attack, defense, maxHp, magic)
export const applyCompanionStatBonuses = (player: Player, companions: Companion[]): Player => {
  const bonuses = calculateCompanionBonuses(companions);
  
  const newPlayer = { ...player };
  
  // Apply flat stat bonuses
  newPlayer.attack = player.attack + bonuses.attack;
  newPlayer.defense = player.defense + bonuses.defense;
  
  // Max HP bonus
  if (bonuses.maxHp > 0) {
    const hpIncrease = bonuses.maxHp;
    newPlayer.maxHp = player.maxHp + hpIncrease;
    newPlayer.hp = Math.min(player.hp + hpIncrease, newPlayer.maxHp);
  }
  
  return newPlayer;
};

// Get XP multiplier from companions
export const getCompanionXPMultiplier = (companions: Companion[]): number => {
  const bonuses = calculateCompanionBonuses(companions);
  return 1 + (bonuses.xpBonus / 100);
};

// Get item drop bonus from companions
export const getCompanionItemFindBonus = (companions: Companion[]): number => {
  const bonuses = calculateCompanionBonuses(companions);
  return bonuses.itemFind / 100;
};

// Get dodge chance from companions
export const getCompanionDodgeChance = (companions: Companion[]): number => {
  const bonuses = calculateCompanionBonuses(companions);
  return bonuses.dodge / 100;
};

// Get vision bonus from companions
export const getCompanionVisionBonus = (companions: Companion[]): number => {
  const bonuses = calculateCompanionBonuses(companions);
  return bonuses.vision;
};

// Get magic bonus from companions
export const getCompanionMagicBonus = (companions: Companion[]): number => {
  const bonuses = calculateCompanionBonuses(companions);
  return bonuses.magic;
};

// Check if a position has a rescuable companion
export const getCompanionAtPosition = (
  position: Position, 
  companions: RescuableCompanion[]
): RescuableCompanion | undefined => {
  return companions.find(
    c => c.position.x === position.x && c.position.y === position.y && !c.rescued
  );
};
