import { useState, useEffect } from 'react';
import { GameState, Direction, Monster } from '@/types/game';
import { RescuableCompanion } from '@/types/companion';
import { Chest, CHEST_RARITY_COLORS } from '@/types/chest';
import playerSprite from '@/assets/player-squirrel.png';

interface GameGridProps {
  gameState: GameState;
  spellEffect?: { active: boolean; timestamp: number };
  rescuableCompanions?: RescuableCompanion[];
  chests?: Chest[];
}

// Larger isometric tile dimensions for smoother visuals
const TILE_WIDTH = 48;
const TILE_HEIGHT = 24;
const WALL_HEIGHT = 18;

// Simple hash for per-tile variation (deterministic based on position)
const tileHash = (x: number, y: number, seed: number = 0): number => {
  const h = ((x * 374761393 + y * 668265263 + seed) ^ (x * 1274126177)) >>> 0;
  return (h % 1000) / 1000; // 0-1
};

// Get slight color variation for natural look
const varyHSL = (baseH: number, baseS: number, baseL: number, x: number, y: number, hRange = 4, sRange = 5, lRange = 4): string => {
  const h = baseH + (tileHash(x, y, 1) - 0.5) * hRange * 2;
  const s = baseS + (tileHash(x, y, 2) - 0.5) * sRange * 2;
  const l = baseL + (tileHash(x, y, 3) - 0.5) * lRange * 2;
  return `${h} ${Math.max(0, s)}% ${Math.max(0, Math.min(100, l))}%`;
};

// Get the appropriate sprite based on direction
const getDirectionSprite = (direction: Direction): { sprite: string; flip: boolean } => {
  switch (direction) {
    case 'left':
    case 'up-left':
    case 'down-left':
      return { sprite: playerSprite, flip: true };
    default:
      return { sprite: playerSprite, flip: false };
  }
};

// Convert grid coordinates to isometric screen coordinates
const toIsometric = (x: number, y: number): { screenX: number; screenY: number } => {
  const screenX = (x - y) * (TILE_WIDTH / 2);
  const screenY = (x + y) * (TILE_HEIGHT / 2);
  return { screenX, screenY };
};

// Hook to track window size
const useWindowSize = () => {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
};

// --- Tile texture generators ---

const grassTexture = (x: number, y: number) => {
  const base = varyHSL(120, 50, 38, x, y, 8, 10, 6);
  const highlight = varyHSL(115, 55, 48, x, y, 6, 8, 5);
  const shadow = varyHSL(125, 45, 28, x, y, 5, 8, 4);
  const detail = tileHash(x, y, 7);
  
  // Layered gradient for organic grass look
  const angle = 100 + (tileHash(x, y, 5) - 0.5) * 60;
  const midStop = 35 + detail * 30;
  
  return `
    linear-gradient(${angle}deg, 
      hsl(${shadow}) 0%, 
      hsl(${base}) ${midStop}%, 
      hsl(${highlight}) 100%
    )
  `.trim();
};

const grassOverlay = (x: number, y: number) => {
  // Add grass blade-like streaks using thin gradients
  const angle = 75 + tileHash(x, y, 10) * 30;
  const bladeColor = varyHSL(118, 60, 52, x, y, 6, 6, 8);
  const pos = tileHash(x, y, 11) * 60 + 10;
  
  return `linear-gradient(${angle}deg, 
    transparent ${pos - 4}%, 
    hsl(${bladeColor} / 0.3) ${pos}%, 
    transparent ${pos + 4}%
  )`;
};

const stoneFloorTexture = (x: number, y: number, baseH: number, baseS: number, baseL: number) => {
  const base = varyHSL(baseH, baseS, baseL, x, y, 3, 4, 5);
  const light = varyHSL(baseH, baseS - 2, baseL + 6, x, y, 3, 3, 4);
  const dark = varyHSL(baseH, baseS + 2, baseL - 5, x, y, 2, 3, 3);
  const crackAngle = tileHash(x, y, 6) * 180;
  const crackPos = 30 + tileHash(x, y, 8) * 40;
  
  return [
    // Base stone color with subtle grain
    `linear-gradient(135deg, hsl(${base}) 0%, hsl(${light}) 50%, hsl(${base}) 100%)`,
    // Crack/vein detail
    `linear-gradient(${crackAngle}deg, 
      transparent ${crackPos - 2}%, 
      hsl(${dark} / 0.25) ${crackPos}%, 
      transparent ${crackPos + 2}%
    )`,
  ].join(', ');
};

const wallTopTexture = (x: number, y: number, baseH: number, baseS: number, baseL: number) => {
  const base = varyHSL(baseH, baseS, baseL, x, y, 3, 3, 4);
  const light = varyHSL(baseH, baseS - 1, baseL + 5, x, y, 2, 2, 3);
  return `linear-gradient(135deg, hsl(${base}) 0%, hsl(${light}) 60%, hsl(${base} / 0.85) 100%)`;
};

const wallSideTexture = (x: number, y: number, baseH: number, baseS: number, baseL: number, direction: 'left' | 'right') => {
  const base = varyHSL(baseH, baseS, baseL, x, y, 2, 3, 3);
  const dark = varyHSL(baseH, baseS + 2, baseL - 4, x, y, 2, 2, 3);
  const lightMod = direction === 'right' ? -2 : 0;
  
  // Vertical stone grain
  const grainPos = 30 + tileHash(x, y, direction === 'left' ? 20 : 21) * 40;
  
  return [
    `linear-gradient(180deg, hsl(${base}) 0%, hsl(${dark}) 100%)`,
    `linear-gradient(90deg, 
      transparent ${grainPos - 3}%, 
      hsl(${varyHSL(baseH, baseS, baseL + lightMod - 6, x, y, 1, 1, 2)} / 0.15) ${grainPos}%, 
      transparent ${grainPos + 3}%
    )`,
  ].join(', ');
};

const nestTexture = (x: number, y: number) => {
  const base = varyHSL(30, 50, 32, x, y, 6, 8, 5);
  const light = varyHSL(35, 55, 40, x, y, 5, 6, 4);
  const dark = varyHSL(25, 40, 22, x, y, 4, 5, 3);
  const weaveAngle = (tileHash(x, y, 15) > 0.5 ? 45 : -45) + tileHash(x, y, 16) * 20;
  
  return [
    `linear-gradient(${weaveAngle}deg, hsl(${dark}) 0%, hsl(${base}) 40%, hsl(${light}) 70%, hsl(${base}) 100%)`,
    `repeating-linear-gradient(${weaveAngle + 90}deg, 
      transparent 0px, transparent 3px, 
      hsl(${dark} / 0.2) 3px, hsl(${dark} / 0.2) 4px
    )`,
  ].join(', ');
};

// Tree bark texture - warm browns with vertical grain and knot patterns
const barkTopTexture = (x: number, y: number) => {
  const base = varyHSL(22, 35, 22, x, y, 5, 8, 4);
  const light = varyHSL(28, 40, 28, x, y, 4, 6, 3);
  const dark = varyHSL(18, 30, 15, x, y, 3, 5, 3);
  
  return [
    `linear-gradient(135deg, hsl(${dark}) 0%, hsl(${base}) 50%, hsl(${light}) 100%)`,
    // Bark ring pattern
    `radial-gradient(ellipse at ${30 + tileHash(x, y, 30) * 40}% ${30 + tileHash(x, y, 31) * 40}%, 
      hsl(${dark} / 0.3) 0%, transparent 50%
    )`,
  ].join(', ');
};

const barkSideTexture = (x: number, y: number, direction: 'left' | 'right') => {
  const base = varyHSL(20, 32, 18, x, y, 4, 6, 3);
  const dark = varyHSL(16, 28, 12, x, y, 3, 4, 2);
  const groove = varyHSL(14, 25, 8, x, y, 2, 3, 2);
  
  // Vertical bark furrows
  const furrow1 = 20 + tileHash(x, y, direction === 'left' ? 32 : 33) * 25;
  const furrow2 = 55 + tileHash(x, y, direction === 'left' ? 34 : 35) * 25;
  
  return [
    `linear-gradient(180deg, hsl(${base}) 0%, hsl(${dark}) 100%)`,
    `linear-gradient(90deg, 
      transparent ${furrow1 - 4}%, 
      hsl(${groove} / 0.4) ${furrow1 - 1}%, 
      hsl(${groove} / 0.6) ${furrow1}%, 
      hsl(${groove} / 0.4) ${furrow1 + 1}%, 
      transparent ${furrow1 + 4}%,
      transparent ${furrow2 - 4}%, 
      hsl(${groove} / 0.3) ${furrow2 - 1}%, 
      hsl(${groove} / 0.5) ${furrow2}%, 
      hsl(${groove} / 0.3) ${furrow2 + 1}%, 
      transparent ${furrow2 + 4}%
    )`,
  ].join(', ');
};

// Root texture - gnarled brown with wood grain
const rootTopTexture = (x: number, y: number) => {
  const base = varyHSL(25, 38, 25, x, y, 5, 7, 4);
  const light = varyHSL(30, 42, 32, x, y, 4, 5, 3);
  const angle = 90 + tileHash(x, y, 40) * 40;
  
  return `linear-gradient(${angle}deg, hsl(${base}) 0%, hsl(${light}) 50%, hsl(${base}) 100%)`;
};

const rootSideTexture = (x: number, y: number, direction: 'left' | 'right') => {
  const base = varyHSL(22, 35, 20, x, y, 3, 5, 3);
  const dark = varyHSL(18, 30, 14, x, y, 2, 4, 2);
  const grain = 35 + tileHash(x, y, direction === 'left' ? 42 : 43) * 30;
  
  return [
    `linear-gradient(180deg, hsl(${base}) 0%, hsl(${dark}) 100%)`,
    `linear-gradient(90deg, 
      transparent ${grain - 3}%, 
      hsl(${dark} / 0.3) ${grain}%, 
      transparent ${grain + 3}%
    )`,
  ].join(', ');
};

export const GameGrid = ({ gameState, spellEffect, rescuableCompanions = [], chests = [] }: GameGridProps) => {
  const { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT } = useWindowSize();
  const { grid, player, monsters, depth } = gameState;
  
  const gridWidth = grid[0]?.length || 0;
  const gridHeight = grid.length;
  
  // Padding tiles to fill black space around grid at surface level
  const BORDER_PAD = depth === 0 ? 12 : 0;
  const totalWidth = gridWidth + BORDER_PAD * 2;
  const totalHeight = gridHeight + BORDER_PAD * 2;
  
  // Calculate full canvas size for isometric view (including padding)
  const canvasWidth = (totalWidth + totalHeight) * (TILE_WIDTH / 2) + TILE_WIDTH;
  const canvasHeight = (totalWidth + totalHeight) * (TILE_HEIGHT / 2) + WALL_HEIGHT + TILE_HEIGHT + 100;
  
  // Base offset for isometric grid
  const offsetX = canvasWidth / 2;
  const offsetY = TILE_HEIGHT * 2;
  
  // Calculate player's screen position in isometric coordinates (adjust for padding offset)
  const playerIso = toIsometric(player.position.x + BORDER_PAD, player.position.y + BORDER_PAD);
  const playerScreenX = offsetX + playerIso.screenX;
  const playerScreenY = offsetY + playerIso.screenY;
  
  // Calculate camera offset to center player in viewport
  const cameraX = playerScreenX - VIEWPORT_WIDTH / 2;
  const cameraY = playerScreenY - VIEWPORT_HEIGHT / 2;

  // Get depth-based color parameters (H, S, L values)
  const getDepthColorParams = () => {
    if (depth === 0) return {
      wallTopH: 120, wallTopS: 40, wallTopL: 30,
      wallSideH: 120, wallSideS: 40, wallSideL: 20,
      floorH: 120, floorS: 50, floorL: 35,
      caveWallH: 220, caveWallS: 15, caveWallL: 25,
      caveWallSideH: 220, caveWallSideS: 15, caveWallSideL: 15,
    };
    if (depth <= 1) return { wallTopH: 240, wallTopS: 8, wallTopL: 25, wallSideH: 240, wallSideS: 8, wallSideL: 15, floorH: 240, floorS: 6, floorL: 12 };
    if (depth <= 2) return { wallTopH: 220, wallTopS: 10, wallTopL: 28, wallSideH: 220, wallSideS: 10, wallSideL: 18, floorH: 220, floorS: 8, floorL: 14 };
    if (depth <= 3) return { wallTopH: 200, wallTopS: 12, wallTopL: 30, wallSideH: 200, wallSideS: 12, wallSideL: 20, floorH: 200, floorS: 10, floorL: 16 };
    if (depth <= 4) return { wallTopH: 30, wallTopS: 15, wallTopL: 25, wallSideH: 30, wallSideS: 15, wallSideL: 15, floorH: 30, floorS: 12, floorL: 12 };
    if (depth <= 5) return { wallTopH: 15, wallTopS: 20, wallTopL: 22, wallSideH: 15, wallSideS: 20, wallSideL: 12, floorH: 15, floorS: 18, floorL: 10 };
    if (depth <= 6) return { wallTopH: 0, wallTopS: 15, wallTopL: 20, wallSideH: 0, wallSideS: 15, wallSideL: 10, floorH: 0, floorS: 12, floorL: 8 };
    return { wallTopH: 280, wallTopS: 20, wallTopL: 18, wallSideH: 280, wallSideS: 20, wallSideL: 8, floorH: 280, floorS: 15, floorL: 6 };
  };

  const cp = getDepthColorParams();

  // Get sprite for monster type
  const getMonsterSprite = (_monster: Monster): string | null => {
    return null;
  };

  const getCellContent = (x: number, y: number) => {
    if (player.position.x === x && player.position.y === y) {
      return { type: 'player' as const, symbol: null, color: player.color, name: player.name, isBoss: false, monsterType: null, sprite: null };
    }
    const monster = monsters.find(m => m.position.x === x && m.position.y === y);
    if (monster && grid[y][x].visible) {
      return { 
        type: 'monster' as const, symbol: monster.symbol, color: monster.color, name: monster.name, 
        isBoss: monster.isBoss || false, monsterType: monster.type, sprite: getMonsterSprite(monster),
        hp: monster.hp, maxHp: monster.maxHp,
      };
    }
    const companion = rescuableCompanions.find(c => c.position.x === x && c.position.y === y && !c.rescued);
    if (companion && grid[y][x].visible) {
      return {
        type: 'companion' as const, symbol: companion.template.icon, color: 'hsl(45, 100%, 60%)',
        name: companion.template.name, isBoss: false, monsterType: null, sprite: null, rarity: companion.template.rarity,
      };
    }
    const chest = chests.find(c => c.position.x === x && c.position.y === y && !c.opened);
    if (chest && grid[y][x].visible) {
      return {
        type: 'chest' as const, symbol: chest.icon, color: CHEST_RARITY_COLORS[chest.rarity],
        name: chest.rarity, isBoss: false, monsterType: null, sprite: null, chestRarity: chest.rarity,
      };
    }
    return null;
  };

  // Determine if a border tile should be a tree trunk (deterministic scatter)
  const isBorderTree = (bx: number, by: number): boolean => {
    const h = tileHash(bx, by, 99);
    // ~12% of border tiles are tree trunks, clustered in groups
    const cluster = Math.sin(bx * 0.7 + by * 0.5) * 0.5 + Math.cos(by * 0.9 - bx * 0.3) * 0.5;
    return h < 0.12 + Math.max(0, cluster) * 0.08;
  };

  // Determine if a border tile is foliage (near a tree trunk)
  const isBorderFoliage = (bx: number, by: number): boolean => {
    // Check nearby tiles for tree trunks
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (isBorderTree(bx + dx, by + dy)) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          const noise = Math.sin(bx * 2.1 + by * 1.3) * 0.4 + Math.cos(by * 1.7 - bx * 0.9) * 0.3;
          if (dist + noise <= 3) return true;
        }
      }
    }
    return false;
  };

  // Render tiles in correct order (back to front for proper layering)
  const tiles: JSX.Element[] = [];
  
  // Render range includes padding for surface
  const renderMinX = -BORDER_PAD;
  const renderMaxX = gridWidth + BORDER_PAD;
  const renderMinY = -BORDER_PAD;
  const renderMaxY = gridHeight + BORDER_PAD;
  
  for (let y = renderMinY; y < renderMaxY; y++) {
    for (let x = renderMinX; x < renderMaxX; x++) {
      const isInGrid = x >= 0 && x < gridWidth && y >= 0 && y < gridHeight;
      
      // Adjust coordinates for isometric rendering with padding offset
      const renderX = x + BORDER_PAD;
      const renderY = y + BORDER_PAD;
      const { screenX, screenY } = toIsometric(renderX, renderY);
      
      // --- BORDER TILES (outside grid) ---
      if (!isInGrid && depth === 0) {
        const borderIsTree = isBorderTree(x, y);
        const borderIsFoliage = !borderIsTree && isBorderFoliage(x, y);
        
        // Grass floor for all border tiles
        const bg = borderIsTree ? barkTopTexture(x, y) : (borderIsFoliage ? grassTexture(x, y) : grassTexture(x, y));
        const overlay = (!borderIsTree) ? grassOverlay(x, y) : null;
        
        tiles.push(
          <div
            key={`border-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY,
              width: TILE_WIDTH,
              height: TILE_HEIGHT,
              zIndex: renderY + renderX,
            }}
          >
            <div className="iso-tile-floor" style={{ background: bg }} />
            {overlay && (
              <div className="iso-tile-floor" style={{ background: overlay, pointerEvents: 'none' }} />
            )}
          </div>
        );
        
        // Tree trunk on border
        if (borderIsTree) {
          const TRUNK_HEIGHT = 50;
          tiles.push(
            <div
              key={`border-trunk-${x}-${y}`}
              className="absolute"
              style={{
                left: offsetX + screenX - TILE_WIDTH / 2,
                top: offsetY + screenY - TRUNK_HEIGHT,
                width: TILE_WIDTH,
                height: TILE_HEIGHT + TRUNK_HEIGHT,
                zIndex: renderY + renderX + 2,
              }}
            >
              <div className="iso-tile-wall-top" style={{ background: barkTopTexture(x, y) }} />
              <div className="iso-tile-wall-left" style={{ top: `${TILE_HEIGHT / 2}px`, height: TRUNK_HEIGHT, background: barkSideTexture(x, y, 'left') }} />
              <div className="iso-tile-wall-right" style={{ top: `${TILE_HEIGHT / 2}px`, height: TRUNK_HEIGHT, background: barkSideTexture(x, y, 'right') }} />
            </div>
          );
          
          // Canopy for border tree
          const canopySize = 56 + (tileHash(x, y, 50) * 20);
          const canopyH = canopySize * 0.55;
          const hue = 115 + (tileHash(x, y, 51) - 0.5) * 20;
          const sat = 40 + tileHash(x, y, 52) * 20;
          const light = 25 + tileHash(x, y, 53) * 15;
          const light2 = light + 8 + tileHash(x, y, 54) * 8;
          
          tiles.push(
            <div
              key={`border-canopy-${x}-${y}`}
              className="absolute pointer-events-none"
              style={{
                left: offsetX + screenX - canopySize / 2,
                top: offsetY + screenY - 40 - canopyH / 2,
                width: canopySize,
                height: canopyH,
                zIndex: renderY + renderX + 100,
                borderRadius: '50%',
                background: `radial-gradient(ellipse at 40% 35%, 
                  hsl(${hue} ${sat + 10}% ${light2}%) 0%, 
                  hsl(${hue} ${sat}% ${light}%) 50%, 
                  hsl(${hue + 5} ${sat - 5}% ${light - 8}%) 100%
                )`,
                opacity: 0.88 + tileHash(x, y, 55) * 0.12,
                filter: `drop-shadow(0 4px 6px rgba(0,0,0,0.3))`,
              }}
            />
          );
        }
        
        // Foliage canopy for border (even without trunk, neighboring tree canopy)
        if (borderIsFoliage) {
          const canopySize = 46 + (tileHash(x, y, 50) * 16);
          const canopyH = canopySize * 0.55;
          const hue = 115 + (tileHash(x, y, 51) - 0.5) * 20;
          const sat = 40 + tileHash(x, y, 52) * 20;
          const light = 25 + tileHash(x, y, 53) * 15;
          const light2 = light + 8 + tileHash(x, y, 54) * 8;
          
          tiles.push(
            <div
              key={`border-foliage-${x}-${y}`}
              className="absolute pointer-events-none"
              style={{
                left: offsetX + screenX - canopySize / 2,
                top: offsetY + screenY - 40 - canopyH / 2,
                width: canopySize,
                height: canopyH,
                zIndex: renderY + renderX + 100,
                borderRadius: '50%',
                background: `radial-gradient(ellipse at 40% 35%, 
                  hsl(${hue} ${sat + 10}% ${light2}%) 0%, 
                  hsl(${hue} ${sat}% ${light}%) 50%, 
                  hsl(${hue + 5} ${sat - 5}% ${light - 8}%) 100%
                )`,
                opacity: 0.85 + tileHash(x, y, 55) * 0.15,
                filter: `drop-shadow(0 4px 6px rgba(0,0,0,0.3))`,
              }}
            />
          );
        }
        
        continue;
      }
      
      // --- GRID TILES ---
      if (!isInGrid) continue;
      
      const cell = grid[y][x];
      const content = getCellContent(x, y);
      
      const distanceFromPlayer = Math.sqrt(
        Math.pow(x - player.position.x, 2) + Math.pow(y - player.position.y, 2)
      );
      const brightness = cell.visible ? Math.max(0.3, 1 - distanceFromPlayer / 8) : 0.15;
      
      if (!cell.explored) {
        // At depth 0, unexplored tiles still show as grass
        if (depth === 0) {
          tiles.push(
            <div
              key={`${x}-${y}`}
              className="absolute"
              style={{
                left: offsetX + screenX - TILE_WIDTH / 2,
                top: offsetY + screenY,
                width: TILE_WIDTH,
                height: TILE_HEIGHT,
                zIndex: renderY + renderX,
              }}
            >
              <div className="iso-tile-floor" style={{ background: grassTexture(x, y) }} />
              <div className="iso-tile-floor" style={{ background: grassOverlay(x, y), pointerEvents: 'none' }} />
            </div>
          );
        } else {
          tiles.push(
            <div
              key={`${x}-${y}`}
              className="absolute"
              style={{
                left: offsetX + screenX - TILE_WIDTH / 2,
                top: offsetY + screenY,
                width: TILE_WIDTH,
                height: TILE_HEIGHT,
                zIndex: renderY + renderX,
              }}
            >
              <div className="iso-tile-floor" style={{ background: 'hsl(240 8% 4%)' }} />
            </div>
          );
        }
        continue;
      }

      // --- FLOOR TILES ---
      if (cell.type === 'floor' || cell.type === 'stairs' || cell.type === 'grass' || cell.type === 'nest' || cell.type === 'cave_entrance' || cell.type === 'foliage') {
        let tileBackground: string;
        let overlayBackground: string | null = null;
        let tileSymbol: string | null = null;
        let extraStyle: React.CSSProperties = {};
        
        if (cell.type === 'stairs') {
          tileBackground = `linear-gradient(135deg, hsl(38 85% 40%) 0%, hsl(42 90% 50%) 50%, hsl(38 85% 35%) 100%)`;
          tileSymbol = '▼';
        } else if ((cell.type === 'grass' || cell.type === 'foliage') && depth === 0) {
          tileBackground = grassTexture(x, y);
          overlayBackground = grassOverlay(x, y);
        } else if (cell.type === 'nest' && depth === 0) {
          tileBackground = nestTexture(x, y);
        } else if (cell.type === 'cave_entrance' && depth === 0) {
          tileBackground = 'radial-gradient(ellipse, hsl(0 0% 2%) 20%, hsl(20 30% 8%) 60%, hsl(25 35% 15%) 100%)';
          extraStyle = { 
            boxShadow: 'inset 0 0 12px rgba(0,0,0,0.95), 0 0 8px rgba(180, 120, 40, 0.3)',
          };
          tileSymbol = '🕳️';
        } else {
          // Cave floor - textured stone
          tileBackground = stoneFloorTexture(x, y, cp.floorH, cp.floorS, cp.floorL);
        }
        
        tiles.push(
          <div
            key={`floor-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY,
              width: TILE_WIDTH,
              height: TILE_HEIGHT,
              zIndex: renderY + renderX,
              opacity: depth === 0 ? 1 : brightness,
            }}
          >
            <div 
              className="iso-tile-floor"
              style={{ 
                background: tileBackground,
                ...extraStyle,
              }}
            />
            {overlayBackground && (
              <div 
                className="iso-tile-floor"
                style={{ 
                  background: overlayBackground,
                  pointerEvents: 'none',
                }}
              />
            )}
            {tileSymbol && cell.visible && (
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold" 
                style={{ 
                  color: cell.type === 'stairs' ? 'hsl(38 92% 70%)' : 'white', 
                  zIndex: 1,
                  fontSize: cell.type === 'cave_entrance' ? '0.8rem' : '0.8rem',
                }}
              >
                {tileSymbol}
              </div>
            )}
          </div>
        );

        // --- FOLIAGE CANOPY (rendered above ground for foliage tiles) ---
        if (cell.type === 'foliage' && depth === 0) {
          const CANOPY_ELEVATION = 40;
          const canopySize = 56 + (tileHash(x, y, 50) * 20);
          const canopyH = canopySize * 0.55;
          const hue = 115 + (tileHash(x, y, 51) - 0.5) * 20;
          const sat = 40 + tileHash(x, y, 52) * 20;
          const light = 25 + tileHash(x, y, 53) * 15;
          const light2 = light + 8 + tileHash(x, y, 54) * 8;
          
          tiles.push(
            <div
              key={`canopy-${x}-${y}`}
              className="absolute pointer-events-none"
              style={{
                left: offsetX + screenX - canopySize / 2,
                top: offsetY + screenY - CANOPY_ELEVATION - canopyH / 2,
                width: canopySize,
                height: canopyH,
                zIndex: renderY + renderX + 100, // Above everything
                borderRadius: '50%',
                background: `radial-gradient(ellipse at 40% 35%, 
                  hsl(${hue} ${sat + 10}% ${light2}%) 0%, 
                  hsl(${hue} ${sat}% ${light}%) 50%, 
                  hsl(${hue + 5} ${sat - 5}% ${light - 8}%) 100%
                )`,
                opacity: 0.88 + tileHash(x, y, 55) * 0.12,
                filter: `drop-shadow(0 4px 6px rgba(0,0,0,0.3))`,
              }}
            />
          );
        }
      }

      // --- TREE TRUNK (cave_wall at surface) - tall standing trees ---
      if (cell.type === 'cave_wall' && depth === 0) {
        const TRUNK_HEIGHT = 50;
        
        tiles.push(
          <div
            key={`cave-wall-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY - TRUNK_HEIGHT,
              width: TILE_WIDTH,
              height: TILE_HEIGHT + TRUNK_HEIGHT,
              zIndex: renderY + renderX + 2,
            }}
          >
            {/* Top of trunk */}
            <div 
              className="iso-tile-wall-top"
              style={{ background: barkTopTexture(x, y) }}
            />
            {/* Left face - tall trunk */}
            <div 
              className="iso-tile-wall-left"
              style={{ 
                top: `${TILE_HEIGHT / 2}px`,
                height: TRUNK_HEIGHT,
                background: barkSideTexture(x, y, 'left'),
              }}
            />
            {/* Right face - tall trunk */}
            <div 
              className="iso-tile-wall-right"
              style={{ 
                top: `${TILE_HEIGHT / 2}px`,
                height: TRUNK_HEIGHT,
                background: barkSideTexture(x, y, 'right'),
              }}
            />
          </div>
        );
      }

      // --- DUNGEON WALLS ---
      if (cell.type === 'wall') {
        tiles.push(
          <div
            key={`wall-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY - WALL_HEIGHT,
              width: TILE_WIDTH,
              height: TILE_HEIGHT + WALL_HEIGHT,
              zIndex: renderY + renderX + 1,
              opacity: brightness,
            }}
          >
            <div 
              className="iso-tile-wall-top"
              style={{ 
                background: wallTopTexture(x, y, cp.wallTopH, cp.wallTopS, cp.wallTopL),
              }}
            />
            <div 
              className="iso-tile-wall-left"
              style={{ 
                background: wallSideTexture(x, y, cp.wallSideH, cp.wallSideS, cp.wallSideL, 'left'),
              }}
            />
            <div 
              className="iso-tile-wall-right"
              style={{ 
                background: wallSideTexture(x, y, cp.wallSideH, cp.wallSideS, cp.wallSideL, 'right'),
              }}
            />
          </div>
        );
      }

      // --- ROOTS / NEST WALLS ---
      if (cell.type === 'nest_wall' && depth === 0) {
        const ROOT_HEIGHT = 12;
        
        tiles.push(
          <div
            key={`nest-wall-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY - ROOT_HEIGHT,
              width: TILE_WIDTH,
              height: TILE_HEIGHT + ROOT_HEIGHT,
              zIndex: renderY + renderX + 1,
            }}
          >
            <div 
              className="iso-tile-wall-top"
              style={{ background: rootTopTexture(x, y) }}
            />
            <div 
              className="iso-tile-wall-left"
              style={{ 
                height: ROOT_HEIGHT,
                background: rootSideTexture(x, y, 'left'),
              }}
            />
            <div 
              className="iso-tile-wall-right"
              style={{ 
                height: ROOT_HEIGHT,
                background: rootSideTexture(x, y, 'right'),
              }}
            />
          </div>
        );
      }

      // --- ENTITIES ---
      if (content) {
        const entityZ = renderY + renderX + 10;
        
        if (content.type === 'player') {
          tiles.push(
            <div
              key={`player-${x}-${y}`}
              className="absolute torch-flicker"
              style={{
                left: offsetX + screenX - 16,
                top: offsetY + screenY - 20,
                width: 32,
                height: 32,
                zIndex: entityZ,
              }}
            >
              {/* Torch glow under player */}
              <div 
                className="absolute rounded-full torch-glow-pulse"
                style={{
                  left: -28,
                  top: 14,
                  width: 88,
                  height: 44,
                  background: `radial-gradient(ellipse, hsl(var(--torch-glow) / 0.4) 0%, transparent 70%)`,
                  transform: 'rotateX(60deg)',
                  zIndex: -1,
                }}
              />
              {/* Spell effects */}
              {spellEffect?.active && (
                <>
                  <div 
                    key={`spell-ring-1-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%', top: '50%',
                      width: 240, height: 120,
                      marginLeft: -120, marginTop: -50,
                      border: '3px solid rgba(147, 197, 253, 0.8)',
                      borderRadius: '50%',
                      boxShadow: '0 0 20px rgba(147, 197, 253, 0.6), inset 0 0 20px rgba(147, 197, 253, 0.3)',
                      animation: 'spell-ring-expand 0.6s ease-out forwards',
                      zIndex: 1000,
                    }}
                  />
                  <div 
                    key={`spell-ring-2-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%', top: '50%',
                      width: 240, height: 120,
                      marginLeft: -120, marginTop: -50,
                      border: '2px solid rgba(196, 181, 253, 0.7)',
                      borderRadius: '50%',
                      boxShadow: '0 0 15px rgba(196, 181, 253, 0.5)',
                      animation: 'spell-ring-expand 0.6s ease-out 0.1s forwards',
                      opacity: 0, zIndex: 999,
                    }}
                  />
                  <div 
                    key={`spell-ring-3-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%', top: '50%',
                      width: 240, height: 120,
                      marginLeft: -120, marginTop: -50,
                      border: '1px solid rgba(251, 191, 36, 0.6)',
                      borderRadius: '50%',
                      boxShadow: '0 0 10px rgba(251, 191, 36, 0.4)',
                      animation: 'spell-ring-expand 0.6s ease-out 0.2s forwards',
                      opacity: 0, zIndex: 998,
                    }}
                  />
                  <div 
                    key={`spell-flash-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%', top: '50%',
                      width: 80, height: 80,
                      marginLeft: -40, marginTop: -40,
                      background: 'radial-gradient(circle, rgba(147, 197, 253, 0.9) 0%, rgba(147, 197, 253, 0) 70%)',
                      animation: 'spell-flash 0.4s ease-out forwards',
                      zIndex: 1001,
                    }}
                  />
                </>
              )}
              {(() => {
                const { sprite, flip } = getDirectionSprite(player.direction);
                return (
                  <img 
                    src={sprite} 
                    alt="Player"
                    className="w-full h-full object-contain"
                    style={{
                      imageRendering: 'auto',
                      filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.6))',
                      transform: flip ? 'scaleX(-1)' : 'none',
                    }}
                  />
                );
              })()}
            </div>
          );
        } else if (content.type === 'monster') {
          const monsterSize = content.isBoss ? 36 : 28;
          const hpPercent = content.hp && content.maxHp ? (content.hp / content.maxHp) * 100 : 100;
          const hpBarWidth = content.isBoss ? 40 : 30;
          
          tiles.push(
            <div
              key={`monster-${x}-${y}`}
              className={`absolute flex items-center justify-center ${content.isBoss ? 'boss-glow' : ''}`}
              style={{
                left: offsetX + screenX - monsterSize / 2,
                top: offsetY + screenY - monsterSize / 2 - 4,
                width: monsterSize,
                height: monsterSize,
                zIndex: entityZ,
              }}
            >
              {/* Health bar above monster */}
              <div
                className="absolute"
                style={{
                  top: -10,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: hpBarWidth,
                  height: 4,
                  backgroundColor: 'hsl(0 0% 20%)',
                  borderRadius: 2,
                  overflow: 'hidden',
                  border: '1px solid hsl(0 0% 10%)',
                }}
              >
                <div
                  style={{
                    width: `${hpPercent}%`,
                    height: '100%',
                    backgroundColor: hpPercent > 50 ? 'hsl(142 76% 36%)' : hpPercent > 25 ? 'hsl(38 92% 50%)' : 'hsl(0 84% 60%)',
                    transition: 'width 0.2s ease-out',
                  }}
                />
              </div>
              {content.isBoss && (
                <div 
                  className="absolute animate-pulse rounded-full"
                  style={{
                    inset: -8,
                    background: `radial-gradient(circle, ${content.color} 0%, transparent 70%)`,
                    opacity: 0.4,
                  }} 
                />
              )}
              <span 
                className="relative z-10 drop-shadow-lg"
                style={{
                  fontSize: content.isBoss ? '1.5rem' : '1.2rem',
                  textShadow: '0 2px 4px rgba(0,0,0,0.8)',
                }}
              >
                {content.symbol}
              </span>
            </div>
          );
        } else if (content.type === 'companion') {
          tiles.push(
            <div
              key={`companion-${x}-${y}`}
              className="absolute flex items-center justify-center animate-pulse"
              style={{
                left: offsetX + screenX - 16,
                top: offsetY + screenY - 16,
                width: 32,
                height: 32,
                zIndex: entityZ,
              }}
            >
              <div 
                className="absolute rounded-full"
                style={{
                  inset: -8,
                  background: 'radial-gradient(circle, hsl(45 100% 60% / 0.5) 0%, transparent 70%)',
                }} 
              />
              <span 
                className="relative z-10 text-xl"
                style={{
                  filter: 'drop-shadow(0 0 8px hsl(45 100% 60%))',
                }}
              >
                {content.symbol}
              </span>
            </div>
          );
        } else if (content.type === 'chest') {
          const chestColor = content.color;
          tiles.push(
            <div
              key={`chest-${x}-${y}`}
              className="absolute flex items-center justify-center"
              style={{
                left: offsetX + screenX - 16,
                top: offsetY + screenY - 16,
                width: 32,
                height: 32,
                zIndex: entityZ,
              }}
            >
              <div 
                className="absolute rounded-full animate-pulse"
                style={{
                  inset: -10,
                  background: `radial-gradient(circle, ${chestColor} / 0.6 0%, transparent 70%)`,
                }} 
              />
              <div 
                className="absolute"
                style={{
                  bottom: -2,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 24,
                  height: 8,
                  background: 'rgba(0,0,0,0.4)',
                  borderRadius: '50%',
                  filter: 'blur(2px)',
                }}
              />
              <span 
                className="relative z-10 text-xl"
                style={{
                  filter: `drop-shadow(0 0 10px ${chestColor})`,
                }}
              >
                {content.symbol}
              </span>
            </div>
          );
        }
      }
    }
  }

  return (
    <div 
      className="relative overflow-hidden"
      style={{
        width: VIEWPORT_WIDTH,
        height: VIEWPORT_HEIGHT,
      }}
    >
      {/* Ambient lighting overlay */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, hsl(var(--background) / 0.3) 100%)',
          zIndex: 1000,
        }}
      />
      
      <div 
        className="relative transition-transform duration-150 ease-out"
        style={{ 
          width: canvasWidth,
          height: canvasHeight,
          transform: `translate(${-cameraX}px, ${-cameraY}px)`,
        }}
      >
        {tiles}
      </div>
    </div>
  );
};
