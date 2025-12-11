import { GameState, Direction, Monster } from '@/types/game';
import playerSprite from '@/assets/player-squirrel.png';
import goblinSprite from '@/assets/monster-goblin.png';
import orcSprite from '@/assets/monster-orc.png';
import trollSprite from '@/assets/monster-troll.png';
import dragonSprite from '@/assets/monster-dragon.png';
import grassTile from '@/assets/grass-tile.png';
import nestTile from '@/assets/nest-tile.png';
import treeBark from '@/assets/tree-bark.png';
import treeFoliage from '@/assets/tree-foliage.png';

interface GameGridProps {
  gameState: GameState;
}

// Isometric tile dimensions
const TILE_WIDTH = 32;
const TILE_HEIGHT = 16;
const WALL_HEIGHT = 12;

// Get the appropriate sprite based on direction
const getDirectionSprite = (direction: Direction): { sprite: string; flip: boolean } => {
  // Use the same sprite but flip horizontally for left-ward movement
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

// Viewport dimensions (fixed size window)
const VIEWPORT_WIDTH = 600;
const VIEWPORT_HEIGHT = 400;

export const GameGrid = ({ gameState }: GameGridProps) => {
  const { grid, player, monsters, depth } = gameState;
  
  const gridWidth = grid[0]?.length || 0;
  const gridHeight = grid.length;
  
  // Calculate full canvas size for isometric view
  const canvasWidth = (gridWidth + gridHeight) * (TILE_WIDTH / 2) + TILE_WIDTH;
  const canvasHeight = (gridWidth + gridHeight) * (TILE_HEIGHT / 2) + WALL_HEIGHT + TILE_HEIGHT;
  
  // Base offset for isometric grid
  const offsetX = canvasWidth / 2;
  const offsetY = TILE_HEIGHT * 2;
  
  // Calculate player's screen position in isometric coordinates
  const playerIso = toIsometric(player.position.x, player.position.y);
  const playerScreenX = offsetX + playerIso.screenX;
  const playerScreenY = offsetY + playerIso.screenY;
  
  // Calculate camera offset to center player in viewport
  const cameraX = playerScreenX - VIEWPORT_WIDTH / 2;
  const cameraY = playerScreenY - VIEWPORT_HEIGHT / 2;

  // Get depth-based colors
  const getDepthColors = () => {
    // Surface level (depth 0)
    if (depth === 0) return { 
      wallTop: '120 40% 30%', 
      wallSide: '120 40% 20%', 
      floor: '120 50% 35%',
      grass: '120 55% 40%',
      nest: '35 60% 35%',
      tree: '25 50% 25%',
      treeEntrance: '25 30% 15%',
    };
    if (depth <= 1) return { wallTop: '240 8% 25%', wallSide: '240 8% 15%', floor: '240 6% 12%' };
    if (depth <= 2) return { wallTop: '220 10% 28%', wallSide: '220 10% 18%', floor: '220 8% 14%' };
    if (depth <= 3) return { wallTop: '200 12% 30%', wallSide: '200 12% 20%', floor: '200 10% 16%' };
    if (depth <= 4) return { wallTop: '30 15% 25%', wallSide: '30 15% 15%', floor: '30 12% 12%' };
    if (depth <= 5) return { wallTop: '15 20% 22%', wallSide: '15 20% 12%', floor: '15 18% 10%' };
    if (depth <= 6) return { wallTop: '0 15% 20%', wallSide: '0 15% 10%', floor: '0 12% 8%' };
    return { wallTop: '280 20% 18%', wallSide: '280 20% 8%', floor: '280 15% 6%' };
  };

  const colors = getDepthColors();

  // Get sprite for monster type - disabled since generation doesn't support true transparency
  const getMonsterSprite = (_monster: Monster): string | null => {
    // Return null to use emoji symbols instead of sprites with white backgrounds
    return null;
  };

  const getCellContent = (x: number, y: number) => {
    // Player
    if (player.position.x === x && player.position.y === y) {
      return { type: 'player' as const, symbol: null, color: player.color, name: player.name, isBoss: false, monsterType: null, sprite: null };
    }

    // Monsters
    const monster = monsters.find(m => m.position.x === x && m.position.y === y);
    if (monster && grid[y][x].visible) {
      return { 
        type: 'monster' as const, 
        symbol: monster.symbol, 
        color: monster.color, 
        name: monster.name, 
        isBoss: monster.isBoss || false,
        monsterType: monster.type,
        sprite: getMonsterSprite(monster)
      };
    }

    return null;
  };

  // Render tiles in correct order (back to front for proper layering)
  const tiles: JSX.Element[] = [];
  
  for (let y = 0; y < gridHeight; y++) {
    for (let x = 0; x < gridWidth; x++) {
      const cell = grid[y][x];
      const { screenX, screenY } = toIsometric(x, y);
      const content = getCellContent(x, y);
      
      const distanceFromPlayer = Math.sqrt(
        Math.pow(x - player.position.x, 2) + Math.pow(y - player.position.y, 2)
      );
      const brightness = cell.visible ? Math.max(0.3, 1 - distanceFromPlayer / 8) : 0.15;
      
      if (!cell.explored) {
        // Unexplored - render nothing or dark tile
        tiles.push(
          <div
            key={`${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY,
              width: TILE_WIDTH,
              height: TILE_HEIGHT,
              zIndex: y + x,
            }}
          >
            <div className="iso-tile-floor" style={{ background: 'hsl(240 8% 4%)' }} />
          </div>
        );
        continue;
      }

      // Render floor tiles (floor, stairs, grass, nest, tree_entrance)
      if (cell.type === 'floor' || cell.type === 'stairs' || cell.type === 'grass' || cell.type === 'nest' || cell.type === 'tree_entrance') {
        let tileBackground = `linear-gradient(135deg, hsl(${colors.floor}) 0%, hsl(${colors.floor} / 0.8) 100%)`;
        let tileSymbol: string | null = null;
        let isGrass = false;
        let isNest = false;
        let isTreeEntrance = false;
        
        if (cell.type === 'stairs') {
          tileBackground = 'linear-gradient(135deg, hsl(38 92% 40%) 0%, hsl(38 92% 25%) 100%)';
          tileSymbol = '▼';
        } else if (cell.type === 'grass' && depth === 0) {
          isGrass = true;
        } else if (cell.type === 'nest' && depth === 0) {
          isNest = true;
        } else if (cell.type === 'tree_entrance' && depth === 0) {
          isTreeEntrance = true;
          tileSymbol = '🕳️';
        }
        
        tiles.push(
          <div
            key={`floor-${x}-${y}`}
            className="absolute transition-opacity duration-200"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY,
              width: TILE_WIDTH,
              height: TILE_HEIGHT,
              zIndex: y + x,
              opacity: depth === 0 ? 1 : brightness,
            }}
          >
            {isGrass ? (
              <div 
                className="iso-tile-floor"
                style={{ 
                  backgroundImage: `url(${grassTile})`,
                  backgroundSize: '64px 64px',
                  backgroundPosition: `${(x * 16) % 64}px ${(y * 16) % 64}px`,
                }}
              />
            ) : isNest ? (
              <div 
                className="iso-tile-floor"
                style={{ 
                  backgroundImage: `url(${nestTile})`,
                  backgroundSize: '48px 48px',
                  backgroundPosition: `${(x * 12) % 48}px ${(y * 12) % 48}px`,
                }}
              />
            ) : isTreeEntrance ? (
              <div 
                className="iso-tile-floor"
                style={{ 
                  backgroundImage: `url(${treeBark})`,
                  backgroundSize: '32px 32px',
                  backgroundPosition: 'center',
                  filter: 'brightness(0.4)',
                }}
              />
            ) : (
              <div 
                className="iso-tile-floor"
                style={{ background: tileBackground }}
              />
            )}
            {tileSymbol && cell.visible && (
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold" 
                style={{ 
                  color: cell.type === 'stairs' ? 'hsl(38 92% 70%)' : 'white', 
                  zIndex: 1,
                  fontSize: cell.type === 'tree_entrance' ? '0.7rem' : '0.75rem',
                }}
              >
                {tileSymbol}
              </div>
            )}
          </div>
        );
      }

      // Render tree cells as grass floor, with one unified 3D tree rendered at a single point
      if (cell.type === 'tree' && depth === 0) {
        // Render grass under all tree cells
        tiles.push(
          <div
            key={`tree-ground-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY,
              width: TILE_WIDTH,
              height: TILE_HEIGHT,
              zIndex: y + x,
            }}
          >
            <div 
              className="iso-tile-floor"
              style={{ 
                backgroundImage: `url(${grassTile})`,
                backgroundSize: '64px 64px',
                backgroundPosition: `${(x * 16) % 64}px ${(y * 16) % 64}px`,
              }}
            />
          </div>
        );
        
        // Only render the full 3D tree once at the center trunk position
        if (x === 20 && y === 12) {
          const treeIso = toIsometric(20, 12);
          const TRUNK_WIDTH = 40;
          const TRUNK_HEIGHT = 100;
          const FOLIAGE_WIDTH = 120;
          const FOLIAGE_HEIGHT = 80;
          
          // Tree trunk
          tiles.push(
            <div
              key="tree-trunk-main"
              className="absolute"
              style={{
                left: offsetX + treeIso.screenX - TRUNK_WIDTH / 2,
                top: offsetY + treeIso.screenY - TRUNK_HEIGHT + 10,
                width: TRUNK_WIDTH,
                height: TRUNK_HEIGHT,
                zIndex: 200,
              }}
            >
              <div 
                className="w-full h-full"
                style={{ 
                  backgroundImage: `url(${treeBark})`,
                  backgroundSize: '40px 40px',
                  borderRadius: '8px 8px 12px 12px',
                  boxShadow: 'inset -8px 0 16px rgba(0,0,0,0.4), inset 8px 0 16px rgba(255,255,255,0.1), 4px 8px 20px rgba(0,0,0,0.5)',
                }}
              />
              {/* Hole entrance in trunk */}
              <div 
                className="absolute flex items-center justify-center animate-pulse"
                style={{
                  left: TRUNK_WIDTH / 2 - 14,
                  bottom: 20,
                  width: 28,
                  height: 36,
                  background: 'radial-gradient(ellipse, hsl(0 0% 5%) 60%, hsl(25 30% 15%) 100%)',
                  borderRadius: '50% 50% 45% 45%',
                  boxShadow: 'inset 0 0 12px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.6)',
                }}
              >
                <span style={{ fontSize: '1rem', filter: 'brightness(1.5)' }}>🕳️</span>
              </div>
            </div>
          );
          
          // Tree foliage canopy
          tiles.push(
            <div
              key="tree-foliage-main"
              className="absolute"
              style={{
                left: offsetX + treeIso.screenX - FOLIAGE_WIDTH / 2,
                top: offsetY + treeIso.screenY - TRUNK_HEIGHT - FOLIAGE_HEIGHT + 30,
                width: FOLIAGE_WIDTH,
                height: FOLIAGE_HEIGHT,
                zIndex: 250,
              }}
            >
              <div 
                className="w-full h-full"
                style={{ 
                  backgroundImage: `url(${treeFoliage})`,
                  backgroundSize: '60px 60px',
                  borderRadius: '50% 50% 40% 40%',
                  boxShadow: `
                    inset -12px -8px 24px rgba(0,0,0,0.35),
                    inset 12px 8px 24px rgba(255,255,255,0.12),
                    0 12px 30px rgba(0,0,0,0.4)
                  `,
                }}
              />
            </div>
          );
        }
      }

      // Render walls with 3D effect
      if (cell.type === 'wall') {
        tiles.push(
          <div
            key={`wall-${x}-${y}`}
            className="absolute transition-opacity duration-200"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY - WALL_HEIGHT,
              width: TILE_WIDTH,
              height: TILE_HEIGHT + WALL_HEIGHT,
              zIndex: y + x + 1,
              opacity: brightness,
            }}
          >
            {/* Wall top face */}
            <div 
              className="iso-tile-wall-top"
              style={{ 
                background: `linear-gradient(135deg, hsl(${colors.wallTop}) 0%, hsl(${colors.wallTop} / 0.8) 100%)`,
              }}
            />
            {/* Wall left face */}
            <div 
              className="iso-tile-wall-left"
              style={{ 
                background: `linear-gradient(180deg, hsl(${colors.wallSide}) 0%, hsl(${colors.wallSide} / 0.6) 100%)`,
              }}
            />
            {/* Wall right face */}
            <div 
              className="iso-tile-wall-right"
              style={{ 
                background: `linear-gradient(180deg, hsl(${colors.wallSide} / 0.8) 0%, hsl(${colors.wallSide} / 0.4) 100%)`,
              }}
            />
          </div>
        );
      }

      // Render entities on top
      if (content) {
        const entityZ = y + x + 10;
        
        if (content.type === 'player') {
          tiles.push(
            <div
              key={`player-${x}-${y}`}
              className="absolute torch-flicker"
              style={{
                left: offsetX + screenX - 12,
                top: offsetY + screenY - 16,
                width: 24,
                height: 24,
                zIndex: entityZ,
              }}
            >
              {/* Torch glow under player */}
              <div 
                className="absolute rounded-full torch-glow-pulse"
                style={{
                  left: -20,
                  top: 10,
                  width: 64,
                  height: 32,
                  background: `radial-gradient(ellipse, hsl(var(--torch-glow) / 0.4) 0%, transparent 70%)`,
                  transform: 'rotateX(60deg)',
                  zIndex: -1,
                }}
              />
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
          const monsterSize = content.isBoss ? 28 : 22;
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
                  fontSize: content.isBoss ? '1.4rem' : '1.1rem',
                  textShadow: '0 2px 4px rgba(0,0,0,0.8)',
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
      className="relative bg-card/50 border border-border rounded-lg overflow-hidden mx-auto"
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
