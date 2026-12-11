import { Cell, Position, Monster } from '@/types/game';
import { RescuableCompanion } from '@/types/companion';
import { Chest, CHEST_RARITY_COLORS } from '@/types/chest';
import { getMinimapCell, isSecretRoomPosition } from '@/utils/secretRoomLogic';

interface MinimapProps {
  grid: Cell[][];
  playerPosition: Position;
  monsters: Monster[];
  rescuableCompanions?: RescuableCompanion[];
  chests?: Chest[];
  depth: number;
}

const MINIMAP_SIZE = 80;
const CELL_SIZE = 2;

export const Minimap = ({ grid, playerPosition, monsters, rescuableCompanions = [], chests = [], depth }: MinimapProps) => {
  const gridHeight = grid.length;
  const gridWidth = grid[0]?.length || 0;
  
  // Calculate scale to fit the grid in the minimap
  const scale = Math.min(MINIMAP_SIZE / (gridWidth * CELL_SIZE), MINIMAP_SIZE / (gridHeight * CELL_SIZE));
  const scaledCellSize = CELL_SIZE * scale;
  
  // Calculate offset to center the minimap
  const mapWidth = gridWidth * scaledCellSize;
  const mapHeight = gridHeight * scaledCellSize;
  const offsetX = (MINIMAP_SIZE - mapWidth) / 2;
  const offsetY = (MINIMAP_SIZE - mapHeight) / 2;

  return (
    <div className="bg-card/80 border border-border rounded-sm p-1 backdrop-blur-sm">
      <div className="text-[7px] pixel-text text-muted-foreground mb-0.5 text-center">
        {depth === 0 ? '🌳 Surface' : `📍 D${depth}`}
      </div>
      <div 
        className="relative overflow-hidden rounded-sm"
        style={{ 
          width: MINIMAP_SIZE, 
          height: MINIMAP_SIZE,
          background: 'hsl(var(--background))'
        }}
      >
        {/* Grid cells */}
        <svg 
          width={MINIMAP_SIZE} 
          height={MINIMAP_SIZE} 
          className="absolute inset-0"
        >
          {grid.map((row, y) =>
            row.map((actualCell, x) => {
              const cell = getMinimapCell(actualCell, depth);
              if (!cell.explored) return null;
              
              let fill = 'hsl(240 8% 15%)'; // Unexplored
              
              if (cell.type === 'floor' || cell.type === 'grass' || cell.type === 'nest' || cell.type === 'foliage') {
                fill = cell.visible ? 'hsl(240 6% 35%)' : 'hsl(240 6% 22%)';
              } else if (cell.type === 'wall' || cell.type === 'nest_wall' || cell.type === 'cave_wall') {
                fill = cell.visible ? 'hsl(240 8% 45%)' : 'hsl(240 8% 30%)';
              } else if (cell.type === 'stairs') {
                fill = 'hsl(45 90% 50%)'; // Gold for stairs
              } else if (cell.type === 'cave_entrance') {
                fill = 'hsl(0 0% 10%)'; // Dark for cave entrance
              }
              
              return (
                <rect
                  key={`${x}-${y}`}
                  x={offsetX + x * scaledCellSize}
                  y={offsetY + y * scaledCellSize}
                  width={scaledCellSize}
                  height={scaledCellSize}
                  fill={fill}
                />
              );
            })
          )}
          
          {/* Companions (yellow dots) */}
          {rescuableCompanions
            .filter(c => !c.rescued && !isSecretRoomPosition(grid, c.position) && grid[c.position.y]?.[c.position.x]?.visible)
            .map(companion => (
              <circle
                key={companion.id}
                cx={offsetX + companion.position.x * scaledCellSize + scaledCellSize / 2}
                cy={offsetY + companion.position.y * scaledCellSize + scaledCellSize / 2}
                r={scaledCellSize * 0.8}
                fill="hsl(45 100% 60%)"
                className="animate-pulse"
              />
            ))
          }
          
          {/* Chests (colored by rarity) */}
          {chests
            .filter(c => !c.isSecret && !c.opened && !isSecretRoomPosition(grid, c.position) && grid[c.position.y]?.[c.position.x]?.visible)
            .map(chest => (
              <rect
                key={chest.id}
                x={offsetX + chest.position.x * scaledCellSize}
                y={offsetY + chest.position.y * scaledCellSize}
                width={scaledCellSize * 1.2}
                height={scaledCellSize * 1.2}
                fill={CHEST_RARITY_COLORS[chest.rarity]}
                className="animate-pulse"
              />
            ))
          }
          
          {/* Monsters (red dots) */}
          {monsters
            .filter(m => !isSecretRoomPosition(grid, m.position) && grid[m.position.y]?.[m.position.x]?.visible)
            .map(monster => (
              <circle
                key={monster.id}
                cx={offsetX + monster.position.x * scaledCellSize + scaledCellSize / 2}
                cy={offsetY + monster.position.y * scaledCellSize + scaledCellSize / 2}
                r={monster.isBoss ? scaledCellSize * 1.2 : scaledCellSize * 0.7}
                fill={monster.isBoss ? 'hsl(0 80% 50%)' : 'hsl(0 60% 45%)'}
              />
            ))
          }
          
          {/* Player (green dot) */}
          {!isSecretRoomPosition(grid, playerPosition) && <circle
            cx={offsetX + playerPosition.x * scaledCellSize + scaledCellSize / 2}
            cy={offsetY + playerPosition.y * scaledCellSize + scaledCellSize / 2}
            r={scaledCellSize * 1.2}
            fill="hsl(120 60% 50%)"
            stroke="hsl(120 80% 70%)"
            strokeWidth={1}
          />}
        </svg>
      </div>
      
      {/* Legend */}
      <div className="flex justify-center gap-1 mt-0.5 text-[6px] text-muted-foreground flex-wrap">
        <span className="flex items-center gap-0.5">
          <span className="w-1 h-1 rounded-full bg-primary" /> You
        </span>
        <span className="flex items-center gap-0.5">
          <span className="w-1 h-1 rounded-full bg-destructive" /> Foe
        </span>
        <span className="flex items-center gap-0.5">
          <span className="w-1 h-1 rounded-sm" style={{ background: 'hsl(45 100% 55%)' }} /> Loot
        </span>
      </div>
    </div>
  );
};
