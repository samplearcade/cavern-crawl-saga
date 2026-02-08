import { GameState, Player, Monster, Cell, Position } from '@/types/game';
import { Equipment, PlayerEquipment, InventoryItem, Consumable, isConsumable, isEquipment } from '@/types/equipment';

const GRID_SIZE = 40;

export const createInitialPlayer = (): Player => ({
  id: 'player',
  position: { x: 20, y: 20 },
  hp: 30,
  maxHp: 30,
  attack: 5,
  defense: 2,
  level: 1,
  xp: 0,
  xpToNextLevel: 10,
  name: 'Adventurer',
  symbol: '@',
  color: 'hsl(var(--player))',
  direction: 'down',
  statPoints: 0,
  baseAttack: 5,
  baseDefense: 2,
  baseMaxHp: 30,
  equipment: {
    weapon: null,
    armor: null,
    accessory: null,
  },
  inventory: {
    items: [],
    maxSlots: 10,
  },
  // Magic system
  mana: 20,
  maxMana: 20,
  baseMagic: 8,
});

// Calculate total stats including equipment bonuses
export const calculatePlayerStats = (player: Player): { attack: number; defense: number; maxHp: number } => {
  let attack = player.baseAttack;
  let defense = player.baseDefense;
  let maxHp = player.baseMaxHp;

  const slots: (keyof PlayerEquipment)[] = ['weapon', 'armor', 'accessory'];
  for (const slot of slots) {
    const item = player.equipment[slot];
    if (item) {
      attack += item.stats.attack || 0;
      defense += item.stats.defense || 0;
      maxHp += item.stats.maxHp || 0;
    }
  }

  return { attack, defense, maxHp };
};

// Equip an item from inventory
export const equipItem = (player: Player, item: Equipment): Player => {
  const slot = item.slot;
  const currentEquipped = player.equipment[slot];
  
  // Remove item from inventory
  const newInventory = player.inventory.items.filter(i => i.id !== item.id);
  
  // If there's already an equipped item, move it to inventory
  if (currentEquipped) {
    newInventory.push(currentEquipped);
  }
  
  const newPlayer = {
    ...player,
    equipment: {
      ...player.equipment,
      [slot]: item,
    },
    inventory: {
      ...player.inventory,
      items: newInventory,
    },
  };
  
  // Recalculate stats
  const stats = calculatePlayerStats(newPlayer);
  newPlayer.attack = stats.attack;
  newPlayer.defense = stats.defense;
  newPlayer.maxHp = stats.maxHp;
  
  // Adjust current HP if max HP changed
  if (newPlayer.hp > newPlayer.maxHp) {
    newPlayer.hp = newPlayer.maxHp;
  }
  
  return newPlayer;
};

// Unequip an item to inventory
export const unequipItem = (player: Player, slot: keyof PlayerEquipment): Player => {
  const item = player.equipment[slot];
  if (!item) return player;
  
  // Check if inventory has space
  if (player.inventory.items.length >= player.inventory.maxSlots) {
    return player; // No space
  }
  
  const newPlayer = {
    ...player,
    equipment: {
      ...player.equipment,
      [slot]: null,
    },
    inventory: {
      ...player.inventory,
      items: [...player.inventory.items, item],
    },
  };
  
  // Recalculate stats
  const stats = calculatePlayerStats(newPlayer);
  newPlayer.attack = stats.attack;
  newPlayer.defense = stats.defense;
  newPlayer.maxHp = stats.maxHp;
  
  // Adjust current HP if max HP decreased
  if (newPlayer.hp > newPlayer.maxHp) {
    newPlayer.hp = newPlayer.maxHp;
  }
  
  return newPlayer;
};

// Discard an item for XP
export const discardItem = (player: Player, item: InventoryItem): { player: Player; xpGained: number } => {
  const newInventory = player.inventory.items.filter(i => i.id !== item.id);
  
  return {
    player: {
      ...player,
      inventory: {
        ...player.inventory,
        items: newInventory,
      },
    },
    xpGained: item.xpValue,
  };
};

// Add item to inventory (returns false if full)
export const addItemToInventory = (player: Player, item: InventoryItem): { player: Player; success: boolean } => {
  if (player.inventory.items.length >= player.inventory.maxSlots) {
    return { player, success: false };
  }
  
  return {
    player: {
      ...player,
      inventory: {
        ...player.inventory,
        items: [...player.inventory.items, item],
      },
    },
    success: true,
  };
};

// Use a consumable item
export interface UseConsumableResult {
  player: Player;
  success: boolean;
  message: string;
  healedAmount?: number;
  manaRestored?: number;
}

export const useConsumable = (player: Player, consumable: Consumable): UseConsumableResult => {
  // Remove consumable from inventory
  const newInventory = player.inventory.items.filter(i => i.id !== consumable.id);
  
  let newPlayer = {
    ...player,
    inventory: {
      ...player.inventory,
      items: newInventory,
    },
  };
  
  let healedAmount = 0;
  let manaRestored = 0;
  let message = '';
  
  switch (consumable.consumableType) {
    case 'health_potion':
    case 'greater_health_potion':
      const maxHeal = newPlayer.maxHp - newPlayer.hp;
      healedAmount = Math.min(consumable.effectValue, maxHeal);
      newPlayer.hp = Math.min(newPlayer.hp + consumable.effectValue, newPlayer.maxHp);
      message = healedAmount > 0 
        ? `Restored ${healedAmount} HP!` 
        : 'Already at full health!';
      break;
      
    case 'mana_potion':
    case 'greater_mana_potion':
      const maxMana = newPlayer.maxMana - newPlayer.mana;
      manaRestored = Math.min(consumable.effectValue, maxMana);
      newPlayer.mana = Math.min(newPlayer.mana + consumable.effectValue, newPlayer.maxMana);
      message = manaRestored > 0 
        ? `Restored ${manaRestored} mana!` 
        : 'Already at full mana!';
      break;
  }
  
  return {
    player: newPlayer,
    success: true,
    message,
    healedAmount,
    manaRestored,
  };
};

// Magic spell types
export type SpellType = 'arcane_burst' | 'frost_nova' | 'fire_bolt';

export interface SpellResult {
  player: Player;
  monstersHit: Monster[];
  damageDealt: { monsterId: string; damage: number }[];
  monstersKilled: Monster[];
  totalXp: number;
  message: string;
  success: boolean;
}

// Cast arcane burst - damages all monsters within range
export const castSpell = (
  player: Player,
  monsters: Monster[],
  spellType: SpellType = 'arcane_burst'
): SpellResult => {
  const MANA_COST = 5;
  const SPELL_RANGE = 3;
  
  // Check mana
  if (player.mana < MANA_COST) {
    return {
      player,
      monstersHit: [],
      damageDealt: [],
      monstersKilled: [],
      totalXp: 0,
      message: 'Not enough mana!',
      success: false,
    };
  }
  
  // Find monsters in range
  const monstersInRange = monsters.filter(m => {
    const dx = Math.abs(m.position.x - player.position.x);
    const dy = Math.abs(m.position.y - player.position.y);
    return Math.max(dx, dy) <= SPELL_RANGE;
  });
  
  if (monstersInRange.length === 0) {
    // Still consume mana but no targets
    return {
      player: { ...player, mana: player.mana - MANA_COST },
      monstersHit: [],
      damageDealt: [],
      monstersKilled: [],
      totalXp: 0,
      message: '✨ Arcane burst hits nothing!',
      success: true,
    };
  }
  
  // Calculate damage based on magic stat
  const baseDamage = player.baseMagic;
  const damageDealt: { monsterId: string; damage: number }[] = [];
  const monstersKilled: Monster[] = [];
  let totalXp = 0;
  
  const updatedMonsters = monstersInRange.map(m => {
    // Damage varies slightly
    const variance = 0.8 + Math.random() * 0.4;
    const damage = Math.floor(baseDamage * variance);
    const newHp = Math.max(0, m.hp - damage);
    
    damageDealt.push({ monsterId: m.id, damage });
    
    if (newHp <= 0) {
      monstersKilled.push(m);
      totalXp += m.xpReward;
    }
    
    return { ...m, hp: newHp };
  });
  
  const killedCount = monstersKilled.length;
  const hitCount = monstersInRange.length;
  
  let message = `✨ Arcane burst hits ${hitCount} ${hitCount === 1 ? 'enemy' : 'enemies'}!`;
  if (killedCount > 0) {
    message += ` ${killedCount} defeated! (+${totalXp} XP)`;
  }
  
  return {
    player: { ...player, mana: player.mana - MANA_COST },
    monstersHit: monstersInRange,
    damageDealt,
    monstersKilled,
    totalXp,
    message,
    success: true,
  };
};

// Flood fill to find all reachable tiles from start position
const getReachableTiles = (grid: Cell[][], start: Position): Position[] => {
  const reachable: Position[] = [];
  const visited = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(false));
  const queue: Position[] = [start];
  visited[start.y][start.x] = true;

  while (queue.length > 0) {
    const pos = queue.shift()!;
    reachable.push(pos);

    // Check all 4 directions
    const directions = [
      { x: pos.x + 1, y: pos.y },
      { x: pos.x - 1, y: pos.y },
      { x: pos.x, y: pos.y + 1 },
      { x: pos.x, y: pos.y - 1 },
    ];

    for (const dir of directions) {
      if (
        dir.x >= 0 && dir.x < GRID_SIZE &&
        dir.y >= 0 && dir.y < GRID_SIZE &&
        !visited[dir.y][dir.x] &&
        (grid[dir.y][dir.x].type === 'floor' || grid[dir.y][dir.x].type === 'grass' || grid[dir.y][dir.x].type === 'nest' || grid[dir.y][dir.x].type === 'cave_entrance' || grid[dir.y][dir.x].type === 'foliage')
      ) {
        visited[dir.y][dir.x] = true;
        queue.push(dir);
      }
    }
  }

  return reachable;
};

// Determine cave style based on depth - more variety
type CaveStyle = 'cavern' | 'tunnels' | 'rooms' | 'maze' | 'mixed';
const getCaveStyle = (depth: number): CaveStyle => {
  const roll = Math.random();
  if (depth <= 2) {
    return roll < 0.7 ? 'cavern' : 'tunnels';
  } else if (depth <= 4) {
    if (roll < 0.35) return 'cavern';
    if (roll < 0.65) return 'tunnels';
    return 'rooms';
  } else if (depth <= 7) {
    if (roll < 0.25) return 'cavern';
    if (roll < 0.50) return 'tunnels';
    if (roll < 0.75) return 'rooms';
    return 'maze';
  } else {
    if (roll < 0.2) return 'cavern';
    if (roll < 0.4) return 'tunnels';
    if (roll < 0.6) return 'rooms';
    if (roll < 0.8) return 'maze';
    return 'mixed';
  }
};

// Generate surface level (depth 0) - forest filled with standing trees
export const generateSurface = (): Cell[][] => {
  const grid: Cell[][] = Array(GRID_SIZE).fill(null).map(() =>
    Array(GRID_SIZE).fill(null).map(() => ({
      type: 'grass' as const,
      explored: true,
      visible: true,
    }))
  );

  // Simple seeded random for deterministic tree placement
  let seed = 42;
  const seededRandom = () => {
    seed = (seed * 16807 + 0) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // === TREE DEFINITIONS ===
  interface TreeDef {
    x: number;
    y: number;
    trunkRadius: number;
    foliageRadius: number;
    isEntrance: boolean;
  }

  const trees: TreeDef[] = [];

  // Entrance tree - large, center-north
  trees.push({ x: 20, y: 12, trunkRadius: 2, foliageRadius: 5, isEntrance: true });

  // Scatter forest trees across the map
  const attempts = 120;
  for (let i = 0; i < attempts; i++) {
    if (trees.length >= 22) break;

    const tx = 3 + Math.floor(seededRandom() * (GRID_SIZE - 6));
    const ty = 3 + Math.floor(seededRandom() * (GRID_SIZE - 6));

    // Check minimum distance from other trees
    const tooClose = trees.some(t => {
      const dist = Math.sqrt((tx - t.x) ** 2 + (ty - t.y) ** 2);
      const minDist = t.isEntrance ? 10 : 6;
      return dist < minDist;
    });

    // Don't place in the nest area (player spawn)
    const nestCX = 20, nestCY = 28;
    const inNest = Math.sqrt((tx - nestCX) ** 2 + (ty - nestCY) ** 2) < 7;

    // Don't place too close to entrance path
    const onPath = Math.abs(tx - 20) <= 2 && ty > 14 && ty < 26;

    if (!tooClose && !inNest && !onPath) {
      const roll = seededRandom();
      const trunkR = roll < 0.5 ? 1 : 1;
      const foliageR = roll < 0.3 ? 3 : roll < 0.7 ? 3 : 4;
      trees.push({ x: tx, y: ty, trunkRadius: trunkR, foliageRadius: foliageR, isEntrance: false });
    }
  }

  // Place each tree on the grid
  for (const tree of trees) {
    // Place trunk tiles (circular)
    for (let dy = -tree.trunkRadius; dy <= tree.trunkRadius; dy++) {
      for (let dx = -tree.trunkRadius; dx <= tree.trunkRadius; dx++) {
        const xx = tree.x + dx;
        const yy = tree.y + dy;
        if (xx < 0 || xx >= GRID_SIZE || yy < 0 || yy >= GRID_SIZE) continue;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= tree.trunkRadius) {
          grid[yy][xx].type = 'cave_wall'; // trunk
        }
      }
    }

    // Place foliage tiles around trunk
    for (let dy = -tree.foliageRadius; dy <= tree.foliageRadius; dy++) {
      for (let dx = -tree.foliageRadius; dx <= tree.foliageRadius; dx++) {
        const xx = tree.x + dx;
        const yy = tree.y + dy;
        if (xx < 0 || xx >= GRID_SIZE || yy < 0 || yy >= GRID_SIZE) continue;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // Irregular canopy edge
        const noise = Math.sin(xx * 2.1 + yy * 1.3) * 0.4 + Math.cos(yy * 1.7 - xx * 0.9) * 0.3;
        if (dist + noise <= tree.foliageRadius && grid[yy][xx].type === 'grass') {
          grid[yy][xx].type = 'foliage';
        }
      }
    }

    // Entrance tree: place cave_entrance at the base
    if (tree.isEntrance) {
      const entranceY = tree.y + tree.trunkRadius + 1;
      grid[entranceY][tree.x].type = 'cave_entrance';
      // Clear walkable path south of entrance
      for (let clearY = entranceY + 1; clearY <= entranceY + 3; clearY++) {
        for (let clearX = tree.x - 1; clearX <= tree.x + 1; clearX++) {
          if (clearX >= 0 && clearX < GRID_SIZE && clearY >= 0 && clearY < GRID_SIZE) {
            if (grid[clearY][clearX].type === 'foliage' || grid[clearY][clearX].type === 'cave_wall') {
              grid[clearY][clearX].type = 'grass';
            }
          }
        }
      }
    }
  }

  // === SQUIRREL NEST (DREY) ===
  const nestCX = 20;
  const nestCY = 28;
  const nestRadius = 3;

  // Nest floor
  for (let y = nestCY - nestRadius; y <= nestCY + nestRadius; y++) {
    for (let x = nestCX - nestRadius; x <= nestCX + nestRadius; x++) {
      if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) continue;
      const dx = x - nestCX;
      const dy = y - nestCY;
      if (Math.sqrt(dx * dx + dy * dy) <= nestRadius) {
        grid[y][x].type = 'nest';
      }
    }
  }

  // Nest rim walls - leave opening toward the tree (north)
  for (let y = nestCY - nestRadius - 1; y <= nestCY + nestRadius + 1; y++) {
    for (let x = nestCX - nestRadius - 1; x <= nestCX + nestRadius + 1; x++) {
      if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) continue;
      const dx = x - nestCX;
      const dy = y - nestCY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > nestRadius && distance <= nestRadius + 1.2) {
        const angle = Math.atan2(dy, dx);
        const isOpening = angle < -1.0 && angle > -2.1;
        if (!isOpening) {
          grid[y][x].type = 'nest_wall';
        }
      }
    }
  }

  // Clear path from nest to entrance tree
  for (let y = nestCY - nestRadius - 1; y >= 16; y--) {
    for (let dx = -1; dx <= 1; dx++) {
      const xx = nestCX + dx;
      if (xx >= 0 && xx < GRID_SIZE && y >= 0 && y < GRID_SIZE) {
        if (grid[y][xx].type === 'foliage') {
          grid[y][xx].type = 'grass';
        }
      }
    }
  }

  return grid;
};

export const generateCave = (depth: number = 1): { grid: Cell[][]; stairPos: Position } => {
  // Depth 0 is the surface
  if (depth === 0) {
    return { grid: generateSurface(), stairPos: { x: 0, y: 0 } };
  }

  const grid: Cell[][] = Array(GRID_SIZE).fill(null).map(() =>
    Array(GRID_SIZE).fill(null).map(() => ({
      type: 'wall' as const,
      explored: false,
      visible: false,
    }))
  );

  const style = getCaveStyle(depth);

  if (style === 'rooms') {
    // Generate rooms connected by corridors
    const rooms: Array<{ x: number; y: number; width: number; height: number }> = [];
    const numRooms = 5 + Math.floor(Math.random() * 4);
    
    for (let i = 0; i < numRooms; i++) {
      const width = 4 + Math.floor(Math.random() * 6);
      const height = 4 + Math.floor(Math.random() * 6);
      const x = 3 + Math.floor(Math.random() * (GRID_SIZE - width - 6));
      const y = 3 + Math.floor(Math.random() * (GRID_SIZE - height - 6));
      
      // Carve out room
      for (let ry = y; ry < y + height; ry++) {
        for (let rx = x; rx < x + width; rx++) {
          grid[ry][rx].type = 'floor';
        }
      }
      
      rooms.push({ x, y, width, height });
      
      // Connect to previous room with L-shaped corridor
      if (i > 0) {
        const prevRoom = rooms[i - 1];
        const prevCenterX = Math.floor(prevRoom.x + prevRoom.width / 2);
        const prevCenterY = Math.floor(prevRoom.y + prevRoom.height / 2);
        const centerX = Math.floor(x + width / 2);
        const centerY = Math.floor(y + height / 2);
        
        // Random L-shape direction
        if (Math.random() < 0.5) {
          // Horizontal then vertical
          const minX = Math.min(prevCenterX, centerX);
          const maxX = Math.max(prevCenterX, centerX);
          for (let cx = minX; cx <= maxX; cx++) {
            grid[prevCenterY][cx].type = 'floor';
            if (prevCenterY > 0) grid[prevCenterY - 1][cx].type = 'floor';
          }
          const minY = Math.min(prevCenterY, centerY);
          const maxY = Math.max(prevCenterY, centerY);
          for (let cy = minY; cy <= maxY; cy++) {
            grid[cy][centerX].type = 'floor';
            if (centerX > 0) grid[cy][centerX - 1].type = 'floor';
          }
        } else {
          // Vertical then horizontal
          const minY = Math.min(prevCenterY, centerY);
          const maxY = Math.max(prevCenterY, centerY);
          for (let cy = minY; cy <= maxY; cy++) {
            grid[cy][prevCenterX].type = 'floor';
            if (prevCenterX > 0) grid[cy][prevCenterX - 1].type = 'floor';
          }
          const minX = Math.min(prevCenterX, centerX);
          const maxX = Math.max(prevCenterX, centerX);
          for (let cx = minX; cx <= maxX; cx++) {
            grid[centerY][cx].type = 'floor';
            if (centerY > 0) grid[centerY - 1][cx].type = 'floor';
          }
        }
      }
    }
  } else if (style === 'tunnels') {
    // Narrow winding tunnels
    const openness = 0.20 + (Math.random() * 0.08);
    const randomGrid = Array(GRID_SIZE).fill(null).map(() =>
      Array(GRID_SIZE).fill(null).map(() => Math.random() > openness)
    );
    
    const iterations = 5 + Math.floor(Math.random() * 2);
    for (let i = 0; i < iterations; i++) {
      const newGrid = randomGrid.map((row, y) =>
        row.map((_, x) => {
          const neighbors = countNeighbors(randomGrid, x, y);
          return neighbors >= 6 || (i < 3 && neighbors >= 5);
        })
      );
      randomGrid.splice(0, randomGrid.length, ...newGrid);
    }
    
    randomGrid.forEach((row, y) => {
      row.forEach((isWall, x) => {
        grid[y][x].type = isWall ? 'wall' : 'floor';
      });
    });
  } else if (style === 'maze') {
    // Maze-like structure with many winding paths
    const openness = 0.28 + (Math.random() * 0.08);
    const randomGrid = Array(GRID_SIZE).fill(null).map(() =>
      Array(GRID_SIZE).fill(null).map(() => Math.random() > openness)
    );
    
    for (let i = 0; i < 4; i++) {
      const newGrid = randomGrid.map((row, y) =>
        row.map((_, x) => {
          const neighbors = countNeighbors(randomGrid, x, y);
          return neighbors >= 5 || (i < 2 && neighbors >= 4);
        })
      );
      randomGrid.splice(0, randomGrid.length, ...newGrid);
    }
    
    randomGrid.forEach((row, y) => {
      row.forEach((isWall, x) => {
        grid[y][x].type = isWall ? 'wall' : 'floor';
      });
    });
  } else if (style === 'mixed') {
    // Combination of rooms and organic caves
    const openness = 0.38 + (Math.random() * 0.12);
    const randomGrid = Array(GRID_SIZE).fill(null).map(() =>
      Array(GRID_SIZE).fill(null).map(() => Math.random() > openness)
    );
    
    for (let i = 0; i < 4; i++) {
      const newGrid = randomGrid.map((row, y) =>
        row.map((_, x) => {
          const neighbors = countNeighbors(randomGrid, x, y);
          return neighbors >= 5 || (i < 2 && neighbors >= 4);
        })
      );
      randomGrid.splice(0, randomGrid.length, ...newGrid);
    }
    
    randomGrid.forEach((row, y) => {
      row.forEach((isWall, x) => {
        grid[y][x].type = isWall ? 'wall' : 'floor';
      });
    });
    
    // Add some rectangular rooms
    const numRooms = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < numRooms; i++) {
      const width = 5 + Math.floor(Math.random() * 5);
      const height = 5 + Math.floor(Math.random() * 5);
      const x = 3 + Math.floor(Math.random() * (GRID_SIZE - width - 6));
      const y = 3 + Math.floor(Math.random() * (GRID_SIZE - height - 6));
      
      for (let ry = y; ry < y + height; ry++) {
        for (let rx = x; rx < x + width; rx++) {
          grid[ry][rx].type = 'floor';
        }
      }
    }
  } else {
    // Open cavern style
    const openness = 0.38 + (Math.random() * 0.14);
    const randomGrid = Array(GRID_SIZE).fill(null).map(() =>
      Array(GRID_SIZE).fill(null).map(() => Math.random() > openness)
    );
    
    const iterations = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < iterations; i++) {
      const newGrid = randomGrid.map((row, y) =>
        row.map((_, x) => {
          const neighbors = countNeighbors(randomGrid, x, y);
          return neighbors >= 5 || (i < 2 && neighbors >= 4);
        })
      );
      randomGrid.splice(0, randomGrid.length, ...newGrid);
    }
    
    randomGrid.forEach((row, y) => {
      row.forEach((isWall, x) => {
        grid[y][x].type = isWall ? 'wall' : 'floor';
      });
    });
  }

  // Ensure large center spawn area is floor (8x8)
  for (let y = 16; y < 24; y++) {
    for (let x = 16; x < 24; x++) {
      grid[y][x].type = 'floor';
    }
  }

  // Carve guaranteed wide paths in 8 directions from spawn
  const directions = [
    { angle: 0, distance: 15 },           // East
    { angle: Math.PI / 4, distance: 15 }, // Northeast
    { angle: Math.PI / 2, distance: 15 }, // North
    { angle: 3 * Math.PI / 4, distance: 15 }, // Northwest
    { angle: Math.PI, distance: 15 },     // West
    { angle: 5 * Math.PI / 4, distance: 15 }, // Southwest
    { angle: 3 * Math.PI / 2, distance: 15 }, // South
    { angle: 7 * Math.PI / 4, distance: 15 }, // Southeast
  ];

  for (const dir of directions) {
    const angle = dir.angle + (Math.random() - 0.5) * 0.3; // Slight angle variation
    const distance = dir.distance + Math.floor(Math.random() * 8);
    
    for (let step = 0; step < distance; step++) {
      const x = Math.round(20 + Math.cos(angle) * step);
      const y = Math.round(20 + Math.sin(angle) * step);
      
      if (x >= 3 && x < GRID_SIZE - 3 && y >= 3 && y < GRID_SIZE - 3) {
        // Carve 4x4 areas to ensure wide passages
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
              grid[ny][nx].type = 'floor';
            }
          }
        }
      }
    }
  }

  // Add additional random connecting paths for more variety
  const numExtraPaths = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < numExtraPaths; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 12 + Math.random() * 12;
    
    for (let step = 0; step < distance; step++) {
      const angleWander = angle + (Math.random() - 0.5) * 0.6 * (step / distance);
      const x = Math.round(20 + Math.cos(angleWander) * step);
      const y = Math.round(20 + Math.sin(angleWander) * step);
      
      if (x >= 2 && x < GRID_SIZE - 2 && y >= 2 && y < GRID_SIZE - 2) {
        // Variable width paths
        const pathWidth = 1 + Math.floor(Math.random() * 2);
        for (let dy = -pathWidth; dy <= pathWidth; dy++) {
          for (let dx = -pathWidth; dx <= pathWidth; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
              grid[ny][nx].type = 'floor';
            }
          }
        }
      }
    }
  }

  // Get all reachable tiles from center
  let reachableTiles = getReachableTiles(grid, { x: 20, y: 20 });
  
  // Ensure minimum playable area - if still too small, carve more aggressively
  let attempts = 0;
  while (reachableTiles.length < 300 && attempts < 8) {
    // Carve additional wide paths in all directions
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 15 + Math.random() * 15;
      
      for (let step = 0; step < distance; step++) {
        const x = Math.round(20 + Math.cos(angle) * step);
        const y = Math.round(20 + Math.sin(angle) * step);
        
        if (x >= 3 && x < GRID_SIZE - 3 && y >= 3 && y < GRID_SIZE - 3) {
          // Carve 5x5 areas for guaranteed connectivity
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
                grid[ny][nx].type = 'floor';
              }
            }
          }
        }
      }
    }
    
    reachableTiles = getReachableTiles(grid, { x: 20, y: 20 });
    attempts++;
  }
  
  // Place stairs in a reachable tile far from center
  const farTiles = reachableTiles.filter(pos => {
    const dist = Math.sqrt(Math.pow(pos.x - 20, 2) + Math.pow(pos.y - 20, 2));
    return dist > 8;
  });
  
  let stairPos: Position;
  if (farTiles.length > 0) {
    stairPos = farTiles[Math.floor(Math.random() * farTiles.length)];
  } else if (reachableTiles.length > 0) {
    stairPos = reachableTiles[Math.floor(Math.random() * reachableTiles.length)];
  } else {
    // Fallback: force a position in the bottom-right area and carve a path to it
    stairPos = { x: GRID_SIZE - 5, y: GRID_SIZE - 5 };
    // Carve a guaranteed path from spawn to stairs
    let cx = 20, cy = 20;
    while (cx !== stairPos.x || cy !== stairPos.y) {
      grid[cy][cx].type = 'floor';
      if (cx < stairPos.x) cx++;
      else if (cx > stairPos.x) cx--;
      else if (cy < stairPos.y) cy++;
      else if (cy > stairPos.y) cy--;
    }
  }
  
  grid[stairPos.y][stairPos.x].type = 'stairs';

  return { grid, stairPos };
};

const countNeighbors = (grid: boolean[][], x: number, y: number): number => {
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const ny = y + dy;
      const nx = x + dx;
      if (ny < 0 || ny >= GRID_SIZE || nx < 0 || nx >= GRID_SIZE) {
        count++;
      } else if (grid[ny][nx]) {
        count++;
      }
    }
  }
  return count;
};

const generateBoss = (depth: number, grid: Cell[][]): Monster => {
  // Get reachable tiles far from spawn
  const reachableTiles = getReachableTiles(grid, { x: 20, y: 20 });
  const farTiles = reachableTiles.filter(pos => {
    const dist = Math.abs(pos.x - 20) + Math.abs(pos.y - 20);
    return dist > 10;
  });
  
  const position = farTiles.length > 0 
    ? farTiles[Math.floor(Math.random() * farTiles.length)]
    : { x: 30, y: 30 };

  // Boss types based on depth
  const bossTypes = [
    {
      bossType: 'crystal_guardian' as const,
      name: 'Crystal Guardian',
      symbol: '◆',
      color: 'hsl(200, 80%, 60%)',
      hpMult: 4,
      atkMult: 2,
      defMult: 4,
      xpMult: 5,
      minDepth: 5,
    },
    {
      bossType: 'fungal_overmind' as const,
      name: 'Fungal Overmind',
      symbol: '※',
      color: 'hsl(100, 60%, 50%)',
      hpMult: 3.5,
      atkMult: 1.5,
      defMult: 2,
      xpMult: 5,
      minDepth: 10,
    },
    {
      bossType: 'cave_wyrm' as const,
      name: 'Cave Wyrm',
      symbol: '≈',
      color: 'hsl(280, 70%, 55%)',
      hpMult: 5,
      atkMult: 2.5,
      defMult: 3,
      xpMult: 6,
      minDepth: 15,
    },
    {
      bossType: 'abyssal_horror' as const,
      name: 'Abyssal Horror',
      symbol: '☠',
      color: 'hsl(0, 80%, 40%)',
      hpMult: 6,
      atkMult: 3,
      defMult: 3,
      xpMult: 7,
      minDepth: 20,
    },
    {
      bossType: 'void_tyrant' as const,
      name: 'Void Tyrant',
      symbol: '★',
      color: 'hsl(270, 100%, 30%)',
      hpMult: 7,
      atkMult: 3.5,
      defMult: 4,
      xpMult: 10,
      minDepth: 25,
    },
  ];

  // Select appropriate boss for current depth
  const availableBosses = bossTypes.filter(b => depth >= b.minDepth);
  const bossType = availableBosses[availableBosses.length - 1]; // Use the highest tier available

  const baseHp = 30 + depth * 3;
  const baseAttack = 8 + Math.floor(depth / 2);
  const baseDefense = 3 + Math.floor(depth / 3);
  
  return {
    id: `boss-${depth}`,
    position,
    hp: Math.floor(baseHp * bossType.hpMult),
    maxHp: Math.floor(baseHp * bossType.hpMult),
    attack: Math.floor(baseAttack * bossType.atkMult),
    defense: Math.floor(baseDefense * bossType.defMult),
    xpReward: Math.floor((50 + depth * 5) * bossType.xpMult),
    name: bossType.name,
    symbol: bossType.symbol,
    color: bossType.color,
    type: 'boss',
    isBoss: true,
    bossType: bossType.bossType,
  };
};

export const generateMonsters = (depth: number, grid: Cell[][]): Monster[] => {
  // Boss level - spawn boss instead of regular monsters
  if (depth % 5 === 0) {
    const boss = generateBoss(depth, grid);
    return [boss];
  }

  const monsterCount = Math.min(3 + Math.floor(depth * 1.5), 12);
  const monsters: Monster[] = [];
  
  // Get only reachable floor tiles
  const reachableTiles = getReachableTiles(grid, { x: 20, y: 20 });
  
  // Filter out tiles too close to player spawn
  const validTiles = reachableTiles.filter(pos => {
    const dist = Math.abs(pos.x - 20) + Math.abs(pos.y - 20);
    return dist > 6;
  });

  const monsterTypes: Array<{ type: Monster['type']; minDepth: number; hp: number; attack: number; defense: number; xpBase: number; color: string; symbol: string }> = [
    { type: 'goblin', minDepth: 1, hp: 8, attack: 3, defense: 1, xpBase: 5, color: 'hsl(120, 60%, 45%)', symbol: '👺' },
    { type: 'orc', minDepth: 2, hp: 15, attack: 5, defense: 2, xpBase: 10, color: 'hsl(100, 50%, 40%)', symbol: '👹' },
    { type: 'troll', minDepth: 4, hp: 25, attack: 8, defense: 3, xpBase: 20, color: 'hsl(220, 40%, 50%)', symbol: '🧌' },
    { type: 'dragon', minDepth: 6, hp: 40, attack: 12, defense: 5, xpBase: 50, color: 'hsl(0, 70%, 50%)', symbol: '🐉' },
  ];

  const availableTypes = monsterTypes.filter(m => depth >= m.minDepth);

  for (let i = 0; i < monsterCount && validTiles.length > 0; i++) {
    const posIndex = Math.floor(Math.random() * validTiles.length);
    const position = validTiles[posIndex];
    validTiles.splice(posIndex, 1);

    const monsterType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
    
    // Randomize XP reward (80% to 120% of base)
    const xpVariation = 0.8 + Math.random() * 0.4;
    const xpReward = Math.floor((monsterType.xpBase + depth * 2) * xpVariation);
    
    monsters.push({
      id: `monster-${i}`,
      position,
      hp: monsterType.hp + depth,
      maxHp: monsterType.hp + depth,
      attack: monsterType.attack + Math.floor(depth / 2),
      defense: monsterType.defense,
      xpReward,
      name: monsterType.type.charAt(0).toUpperCase() + monsterType.type.slice(1),
      symbol: monsterType.symbol,
      color: monsterType.color,
      type: monsterType.type,
    });
  }

  return monsters;
};

export const updateVisibility = (grid: Cell[][], playerPos: Position, depth: number): Cell[][] => {
  const newGrid = grid.map(row => row.map(cell => ({ ...cell, visible: false })));
  // Visibility decreases with depth (torchlight gets dimmer)
  const viewRadius = Math.max(3, 6 - Math.floor(depth / 3));

  for (let dy = -viewRadius; dy <= viewRadius; dy++) {
    for (let dx = -viewRadius; dx <= viewRadius; dx++) {
      const x = playerPos.x + dx;
      const y = playerPos.y + dy;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance <= viewRadius && y >= 0 && y < GRID_SIZE && x >= 0 && x < GRID_SIZE) {
        newGrid[y][x].visible = true;
        newGrid[y][x].explored = true;
      }
    }
  }

  return newGrid;
};

export const canMoveTo = (position: Position, grid: Cell[][]): boolean => {
  if (position.y < 0 || position.y >= GRID_SIZE || position.x < 0 || position.x >= GRID_SIZE) {
    return false;
  }
  const cellType = grid[position.y][position.x].type;
  // Can move to floor, stairs, grass, nest, foliage, and cave_entrance (not wall, cave_wall, or nest_wall)
  return cellType !== 'wall' && cellType !== 'cave_wall' && cellType !== 'nest_wall';
};

export const getMonsterAt = (position: Position, monsters: Monster[]): Monster | undefined => {
  return monsters.find(m => m.position.x === position.x && m.position.y === position.y);
};

export const performCombat = (
  attacker: Player | Monster, 
  defender: Player | Monster
): { 
  damage: number; 
  message: string; 
  updatedDefender: Player | Monster;
  defenderDefeated: boolean;
} => {
  console.log(`[COMBAT START] ${attacker.name} (ATK: ${attacker.attack}) vs ${defender.name} (HP: ${defender.hp}/${defender.maxHp}, DEF: ${defender.defense})`);
  
  const baseDamage = Math.max(1, attacker.attack - defender.defense);
  const damage = Math.floor(baseDamage * (0.8 + Math.random() * 0.4));
  const newHp = Math.max(0, defender.hp - damage);
  const isDefeated = newHp <= 0;
  
  console.log(`[COMBAT RESULT] Base damage: ${baseDamage}, Actual damage: ${damage}, New HP: ${newHp}, Defeated: ${isDefeated}`);
  
  const updatedDefender = {
    ...defender,
    hp: newHp,
  };
  
  return {
    damage,
    message: `${attacker.name} attacks ${defender.name} for ${damage} damage! (${newHp}/${defender.maxHp} HP)`,
    updatedDefender,
    defenderDefeated: isDefeated,
  };
};

export const gainXP = (player: Player, xp: number): { player: Player; leveledUp: boolean; message: string; statPointsGained: number } => {
  console.log(`[XP GAIN] Player gaining ${xp} XP. Current: ${player.xp}/${player.xpToNextLevel} (Level ${player.level})`);
  
  let newXp = player.xp + xp;
  let newLevel = player.level;
  let newXpToNextLevel = player.xpToNextLevel;
  let newMaxHp = player.maxHp;
  let newHp = player.hp;
  let newMana = player.mana;
  let newMaxMana = player.maxMana;
  let newStatPoints = player.statPoints;
  let leveledUp = false;
  let totalStatPointsGained = 0;
  let message = `Gained ${xp} XP!`;

  while (newXp >= newXpToNextLevel) {
    newXp -= newXpToNextLevel;
    newLevel++;
    newXpToNextLevel = Math.floor(newXpToNextLevel * 1.5);
    // Award 3 stat points per level up
    newStatPoints += 3;
    totalStatPointsGained += 3;
    // Still give +5 max HP on level up as baseline
    newMaxHp += 5;
    newHp = newMaxHp;
    // Fully restore mana on level up
    newMana = newMaxMana;
    leveledUp = true;
    message = `Level up! You are now level ${newLevel}! +3 stat points`;
  }

  console.log(`[XP GAIN RESULT] New XP: ${newXp}/${newXpToNextLevel}, Level: ${newLevel}, Leveled up: ${leveledUp}, Stat points: ${newStatPoints}`);

  return { 
    player: {
      ...player,
      xp: newXp,
      level: newLevel,
      xpToNextLevel: newXpToNextLevel,
      maxHp: newMaxHp,
      hp: newHp,
      mana: newMana,
      statPoints: newStatPoints,
    },
    leveledUp, 
    message,
    statPointsGained: totalStatPointsGained,
  };
};

export const moveMonsters = (monsters: Monster[], playerPos: Position, grid: Cell[][]): Monster[] => {
  return monsters.map(monster => {
    const dx = playerPos.x - monster.position.x;
    const dy = playerPos.y - monster.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Only move if player is within range and not already adjacent (distance 1 means adjacent)
    if (distance > 8 || distance <= 1.5) return monster;

    // Simple pathfinding - move towards player
    const moveX = dx !== 0 ? Math.sign(dx) : 0;
    const moveY = dy !== 0 ? Math.sign(dy) : 0;

    // Try moving in preferred direction
    let newPos = { x: monster.position.x + moveX, y: monster.position.y };
    // Don't move onto player's position or into walls/other monsters
    if (newPos.x === playerPos.x && newPos.y === playerPos.y) {
      return monster;
    }
    if (!canMoveTo(newPos, grid) || getMonsterAt(newPos, monsters)) {
      newPos = { x: monster.position.x, y: monster.position.y + moveY };
      // Don't move onto player's position
      if (newPos.x === playerPos.x && newPos.y === playerPos.y) {
        return monster;
      }
      if (!canMoveTo(newPos, grid) || getMonsterAt(newPos, monsters)) {
        return monster; // Can't move
      }
    }

    return { ...monster, position: newPos };
  });
};
