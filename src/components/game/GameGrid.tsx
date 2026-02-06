import { useState, useEffect } from 'react';
import { GameState, Direction, Monster } from '@/types/game';
import { RescuableCompanion } from '@/types/companion';
import { Chest, CHEST_RARITY_COLORS } from '@/types/chest';
import playerSprite from '@/assets/player-squirrel.png';
import grassTile from '@/assets/grass-tile.png';
import nestFloor from '@/assets/nest-floor.png';

interface GameGridProps {
  gameState: GameState;
  spellEffect?: { active: boolean; timestamp: number };
  rescuableCompanions?: RescuableCompanion[];
  chests?: Chest[];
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

export const GameGrid = ({ gameState, spellEffect, rescuableCompanions = [], chests = [] }: GameGridProps) => {
  const { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT } = useWindowSize();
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
      caveWall: '220 15% 25%',
      caveWallSide: '220 15% 15%',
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
        sprite: getMonsterSprite(monster),
        hp: monster.hp,
        maxHp: monster.maxHp,
      };
    }

    // Rescuable companions
    const companion = rescuableCompanions.find(c => c.position.x === x && c.position.y === y && !c.rescued);
    if (companion && grid[y][x].visible) {
      return {
        type: 'companion' as const,
        symbol: companion.template.icon,
        color: 'hsl(45, 100%, 60%)',
        name: companion.template.name,
        isBoss: false,
        monsterType: null,
        sprite: null,
        rarity: companion.template.rarity,
      };
    }

    // Chests
    const chest = chests.find(c => c.position.x === x && c.position.y === y && !c.opened);
    if (chest && grid[y][x].visible) {
      return {
        type: 'chest' as const,
        symbol: chest.icon,
        color: CHEST_RARITY_COLORS[chest.rarity],
        name: chest.rarity,
        isBoss: false,
        monsterType: null,
        sprite: null,
        chestRarity: chest.rarity,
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

      // Render floor tiles (floor, stairs, grass, nest, cave_entrance)
      if (cell.type === 'floor' || cell.type === 'stairs' || cell.type === 'grass' || cell.type === 'nest' || cell.type === 'cave_entrance') {
        let tileBackground = `linear-gradient(135deg, hsl(${colors.floor}) 0%, hsl(${colors.floor} / 0.8) 100%)`;
        let tileSymbol: string | null = null;
        let isGrass = false;
        let isNest = false;
        let isCaveEntrance = false;
        
        if (cell.type === 'stairs') {
          tileBackground = 'linear-gradient(135deg, hsl(38 92% 40%) 0%, hsl(38 92% 25%) 100%)';
          tileSymbol = '▼';
        } else if (cell.type === 'grass' && depth === 0) {
          isGrass = true;
        } else if (cell.type === 'nest' && depth === 0) {
          isNest = true;
        } else if (cell.type === 'cave_entrance' && depth === 0) {
          isCaveEntrance = true;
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
                  backgroundImage: `url(${nestFloor})`,
                  backgroundSize: '64px 64px',
                  backgroundPosition: `${(x * 16) % 64}px ${(y * 16) % 64}px`,
                }}
              />
            ) : isCaveEntrance ? (
              <div 
                className="iso-tile-floor animate-pulse"
                style={{ 
                  background: 'radial-gradient(ellipse, hsl(0 0% 5%) 40%, hsl(220 20% 15%) 100%)',
                  boxShadow: 'inset 0 0 8px rgba(0,0,0,0.9)',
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
                  fontSize: cell.type === 'cave_entrance' ? '0.7rem' : '0.75rem',
                }}
              >
                {tileSymbol}
              </div>
            )}
          </div>
        );
      }

      // Render cave wall with 3D effect (surface level)
      if (cell.type === 'cave_wall' && depth === 0) {
        const CAVE_WALL_HEIGHT = 24;
        const caveColors = colors as { caveWall?: string; caveWallSide?: string };
        
        tiles.push(
          <div
            key={`cave-wall-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY - CAVE_WALL_HEIGHT,
              width: TILE_WIDTH,
              height: TILE_HEIGHT + CAVE_WALL_HEIGHT,
              zIndex: y + x + 1,
            }}
          >
            {/* Wall top face */}
            <div 
              className="iso-tile-wall-top"
              style={{ 
                background: `linear-gradient(135deg, hsl(${caveColors.caveWall || '220 15% 25%'}) 0%, hsl(${caveColors.caveWall || '220 15% 25%'} / 0.8) 100%)`,
              }}
            />
            {/* Wall left face */}
            <div 
              className="iso-tile-wall-left"
              style={{ 
                height: CAVE_WALL_HEIGHT,
                background: `linear-gradient(180deg, hsl(${caveColors.caveWallSide || '220 15% 15%'}) 0%, hsl(${caveColors.caveWallSide || '220 15% 15%'} / 0.6) 100%)`,
              }}
            />
            {/* Wall right face */}
            <div 
              className="iso-tile-wall-right"
              style={{ 
                height: CAVE_WALL_HEIGHT,
                background: `linear-gradient(180deg, hsl(${caveColors.caveWallSide || '220 15% 15%'} / 0.8) 0%, hsl(${caveColors.caveWallSide || '220 15% 15%'} / 0.4) 100%)`,
              }}
            />
          </div>
        );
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

      // Render nest walls with 3D woven twig effect (surface level)
      if (cell.type === 'nest_wall' && depth === 0) {
        const NEST_WALL_HEIGHT = 10;
        
        tiles.push(
          <div
            key={`nest-wall-${x}-${y}`}
            className="absolute"
            style={{
              left: offsetX + screenX - TILE_WIDTH / 2,
              top: offsetY + screenY - NEST_WALL_HEIGHT,
              width: TILE_WIDTH,
              height: TILE_HEIGHT + NEST_WALL_HEIGHT,
              zIndex: y + x + 1,
            }}
          >
            {/* Nest wall top face - woven twigs */}
            <div 
              className="iso-tile-wall-top"
              style={{ 
                background: `linear-gradient(135deg, hsl(30 45% 35%) 0%, hsl(25 40% 28%) 100%)`,
              }}
            />
            {/* Nest wall left face - woven texture */}
            <div 
              className="iso-tile-wall-left"
              style={{ 
                height: NEST_WALL_HEIGHT,
                background: `linear-gradient(180deg, hsl(30 40% 25%) 0%, hsl(25 35% 18%) 100%)`,
              }}
            />
            {/* Nest wall right face */}
            <div 
              className="iso-tile-wall-right"
              style={{ 
                height: NEST_WALL_HEIGHT,
                background: `linear-gradient(180deg, hsl(25 35% 22%) 0%, hsl(20 30% 15%) 100%)`,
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
              {/* Spell effect - expanding rings */}
              {spellEffect?.active && (
                <>
                  <div 
                    key={`spell-ring-1-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%',
                      top: '50%',
                      width: 200,
                      height: 100,
                      marginLeft: -100,
                      marginTop: -40,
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
                      left: '50%',
                      top: '50%',
                      width: 200,
                      height: 100,
                      marginLeft: -100,
                      marginTop: -40,
                      border: '2px solid rgba(196, 181, 253, 0.7)',
                      borderRadius: '50%',
                      boxShadow: '0 0 15px rgba(196, 181, 253, 0.5)',
                      animation: 'spell-ring-expand 0.6s ease-out 0.1s forwards',
                      opacity: 0,
                      zIndex: 999,
                    }}
                  />
                  <div 
                    key={`spell-ring-3-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%',
                      top: '50%',
                      width: 200,
                      height: 100,
                      marginLeft: -100,
                      marginTop: -40,
                      border: '1px solid rgba(251, 191, 36, 0.6)',
                      borderRadius: '50%',
                      boxShadow: '0 0 10px rgba(251, 191, 36, 0.4)',
                      animation: 'spell-ring-expand 0.6s ease-out 0.2s forwards',
                      opacity: 0,
                      zIndex: 998,
                    }}
                  />
                  {/* Center flash */}
                  <div 
                    key={`spell-flash-${spellEffect.timestamp}`}
                    className="absolute pointer-events-none"
                    style={{
                      left: '50%',
                      top: '50%',
                      width: 60,
                      height: 60,
                      marginLeft: -30,
                      marginTop: -30,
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
          const monsterSize = content.isBoss ? 28 : 22;
          const hpPercent = content.hp && content.maxHp ? (content.hp / content.maxHp) * 100 : 100;
          const hpBarWidth = content.isBoss ? 32 : 24;
          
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
                  top: -8,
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
                  fontSize: content.isBoss ? '1.4rem' : '1.1rem',
                  textShadow: '0 2px 4px rgba(0,0,0,0.8)',
                }}
              >
                {content.symbol}
              </span>
            </div>
          );
        } else if (content.type === 'companion') {
          // Render rescuable companion with glowing effect
          tiles.push(
            <div
              key={`companion-${x}-${y}`}
              className="absolute flex items-center justify-center animate-pulse"
              style={{
                left: offsetX + screenX - 14,
                top: offsetY + screenY - 14,
                width: 28,
                height: 28,
                zIndex: entityZ,
              }}
            >
              {/* Glow effect */}
              <div 
                className="absolute rounded-full"
                style={{
                  inset: -6,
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
          // Render chest with glowing effect based on rarity
          const chestColor = content.color;
          tiles.push(
            <div
              key={`chest-${x}-${y}`}
              className="absolute flex items-center justify-center"
              style={{
                left: offsetX + screenX - 14,
                top: offsetY + screenY - 14,
                width: 28,
                height: 28,
                zIndex: entityZ,
              }}
            >
              {/* Glow effect */}
              <div 
                className="absolute rounded-full animate-pulse"
                style={{
                  inset: -8,
                  background: `radial-gradient(circle, ${chestColor} / 0.6 0%, transparent 70%)`,
                }} 
              />
              {/* Chest base shadow */}
              <div 
                className="absolute"
                style={{
                  bottom: -2,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 20,
                  height: 6,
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
