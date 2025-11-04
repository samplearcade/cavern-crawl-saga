import { GameState, Player, Monster, Cell, Position } from '@/types/game';

const GRID_SIZE = 20;

export const createInitialPlayer = (): Player => ({
  id: 'player',
  position: { x: 10, y: 10 },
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
});

export const generateCave = (): Cell[][] => {
  const grid: Cell[][] = Array(GRID_SIZE).fill(null).map(() =>
    Array(GRID_SIZE).fill(null).map(() => ({
      type: 'wall' as const,
      explored: false,
      visible: false,
    }))
  );

  // Cellular automata cave generation
  const randomGrid = Array(GRID_SIZE).fill(null).map(() =>
    Array(GRID_SIZE).fill(null).map(() => Math.random() > 0.45)
  );

  // Apply cellular automata rules
  for (let i = 0; i < 4; i++) {
    const newGrid = randomGrid.map((row, y) =>
      row.map((_, x) => {
        const neighbors = countNeighbors(randomGrid, x, y);
        return neighbors >= 5 || (i < 2 && neighbors >= 4);
      })
    );
    randomGrid.splice(0, randomGrid.length, ...newGrid);
  }

  // Convert to game grid
  randomGrid.forEach((row, y) => {
    row.forEach((isWall, x) => {
      grid[y][x].type = isWall ? 'wall' : 'floor';
    });
  });

  // Ensure center is floor
  for (let y = 8; y < 12; y++) {
    for (let x = 8; x < 12; x++) {
      grid[y][x].type = 'floor';
    }
  }

  // Add stairs down in a random floor tile
  const floorTiles = grid.flatMap((row, y) =>
    row.map((cell, x) => (cell.type === 'floor' ? { x, y } : null))
  ).filter(Boolean) as Position[];
  
  if (floorTiles.length > 0) {
    const stairPos = floorTiles[Math.floor(Math.random() * floorTiles.length)];
    grid[stairPos.y][stairPos.x].type = 'stairs';
  }

  return grid;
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

export const generateMonsters = (depth: number, grid: Cell[][]): Monster[] => {
  const monsterCount = Math.min(3 + depth, 10);
  const monsters: Monster[] = [];
  
  const floorTiles = grid.flatMap((row, y) =>
    row.map((cell, x) => (cell.type === 'floor' ? { x, y } : null))
  ).filter(Boolean) as Position[];

  const monsterTypes: Array<{ type: Monster['type']; minDepth: number; hp: number; attack: number; defense: number; xp: number; color: string; symbol: string }> = [
    { type: 'goblin', minDepth: 1, hp: 8, attack: 3, defense: 1, xp: 5, color: 'hsl(var(--monster-weak))', symbol: 'g' },
    { type: 'orc', minDepth: 2, hp: 15, attack: 5, defense: 2, xp: 10, color: 'hsl(var(--monster-medium))', symbol: 'o' },
    { type: 'troll', minDepth: 4, hp: 25, attack: 8, defense: 3, xp: 20, color: 'hsl(var(--monster-strong))', symbol: 'T' },
    { type: 'dragon', minDepth: 6, hp: 40, attack: 12, defense: 5, xp: 50, color: 'hsl(var(--monster-boss))', symbol: 'D' },
  ];

  const availableTypes = monsterTypes.filter(m => depth >= m.minDepth);

  for (let i = 0; i < monsterCount && floorTiles.length > 0; i++) {
    const posIndex = Math.floor(Math.random() * floorTiles.length);
    const position = floorTiles[posIndex];
    floorTiles.splice(posIndex, 1);

    // Skip if too close to center (player spawn)
    if (Math.abs(position.x - 10) < 3 && Math.abs(position.y - 10) < 3) {
      continue;
    }

    const monsterType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
    
    monsters.push({
      id: `monster-${i}`,
      position,
      hp: monsterType.hp + depth,
      maxHp: monsterType.hp + depth,
      attack: monsterType.attack + Math.floor(depth / 2),
      defense: monsterType.defense,
      xpReward: monsterType.xp + depth * 2,
      name: monsterType.type.charAt(0).toUpperCase() + monsterType.type.slice(1),
      symbol: monsterType.symbol,
      color: monsterType.color,
      type: monsterType.type,
    });
  }

  return monsters;
};

export const updateVisibility = (grid: Cell[][], playerPos: Position): Cell[][] => {
  const newGrid = grid.map(row => row.map(cell => ({ ...cell, visible: false })));
  const viewRadius = 5;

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
  return grid[position.y][position.x].type !== 'wall';
};

export const getMonsterAt = (position: Position, monsters: Monster[]): Monster | undefined => {
  return monsters.find(m => m.position.x === position.x && m.position.y === position.y);
};

export const performCombat = (attacker: Player | Monster, defender: Player | Monster): { damage: number; message: string } => {
  const baseDamage = Math.max(1, attacker.attack - defender.defense);
  const damage = Math.floor(baseDamage * (0.8 + Math.random() * 0.4));
  defender.hp = Math.max(0, defender.hp - damage);
  
  return {
    damage,
    message: `${attacker.name} attacks ${defender.name} for ${damage} damage!`,
  };
};

export const gainXP = (player: Player, xp: number): { leveledUp: boolean; message: string } => {
  player.xp += xp;
  let leveledUp = false;
  let message = `Gained ${xp} XP!`;

  while (player.xp >= player.xpToNextLevel) {
    player.xp -= player.xpToNextLevel;
    player.level++;
    player.xpToNextLevel = Math.floor(player.xpToNextLevel * 1.5);
    player.maxHp += 5;
    player.hp = player.maxHp;
    player.attack += 2;
    player.defense += 1;
    leveledUp = true;
    message = `Level up! You are now level ${player.level}!`;
  }

  return { leveledUp, message };
};

export const moveMonsters = (monsters: Monster[], playerPos: Position, grid: Cell[][]): Monster[] => {
  return monsters.map(monster => {
    const dx = playerPos.x - monster.position.x;
    const dy = playerPos.y - monster.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Only move if player is within range
    if (distance > 8) return monster;

    // Simple pathfinding - move towards player
    const moveX = dx !== 0 ? Math.sign(dx) : 0;
    const moveY = dy !== 0 ? Math.sign(dy) : 0;

    // Try moving in preferred direction
    let newPos = { x: monster.position.x + moveX, y: monster.position.y };
    if (!canMoveTo(newPos, grid) || getMonsterAt(newPos, monsters)) {
      newPos = { x: monster.position.x, y: monster.position.y + moveY };
      if (!canMoveTo(newPos, grid) || getMonsterAt(newPos, monsters)) {
        return monster; // Can't move
      }
    }

    return { ...monster, position: newPos };
  });
};
