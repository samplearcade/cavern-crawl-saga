import { GameState } from '@/types/game';

interface GameGridProps {
  gameState: GameState;
}

export const GameGrid = ({ gameState }: GameGridProps) => {
  const { grid, player, monsters, depth } = gameState;
  
  // Get depth-based colors
  const getDepthColor = (baseType: 'wall' | 'floor'): string => {
    if (depth <= 1) return baseType === 'wall' ? 'hsl(var(--depth-1-wall))' : 'hsl(var(--depth-1-floor))';
    if (depth <= 2) return baseType === 'wall' ? 'hsl(var(--depth-2-wall))' : 'hsl(var(--depth-2-floor))';
    if (depth <= 3) return baseType === 'wall' ? 'hsl(var(--depth-3-wall))' : 'hsl(var(--depth-3-floor))';
    if (depth <= 4) return baseType === 'wall' ? 'hsl(var(--depth-4-wall))' : 'hsl(var(--depth-4-floor))';
    if (depth <= 5) return baseType === 'wall' ? 'hsl(var(--depth-5-wall))' : 'hsl(var(--depth-5-floor))';
    if (depth <= 6) return baseType === 'wall' ? 'hsl(var(--depth-6-wall))' : 'hsl(var(--depth-6-floor))';
    return baseType === 'wall' ? 'hsl(var(--depth-deep-wall))' : 'hsl(var(--depth-deep-floor))';
  };

  const getCellContent = (x: number, y: number) => {
    // Player
    if (player.position.x === x && player.position.y === y) {
      return { symbol: player.symbol, color: player.color, name: player.name, isBoss: false };
    }

    // Monsters
    const monster = monsters.find(m => m.position.x === x && m.position.y === y);
    if (monster && grid[y][x].visible) {
      return { symbol: monster.symbol, color: monster.color, name: monster.name, isBoss: monster.isBoss || false };
    }

    // Terrain
    const cell = grid[y][x];
    if (!cell.explored) {
      return { symbol: ' ', color: 'hsl(var(--background))', name: 'Unknown', isBoss: false };
    }

    if (!cell.visible) {
      // Explored but not visible - darker
      if (cell.type === 'wall') return { symbol: '#', color: `${getDepthColor('wall')} / 0.4`, name: 'Wall', isBoss: false };
      if (cell.type === 'stairs') return { symbol: '>', color: 'hsl(var(--secondary) / 0.5)', name: 'Stairs', isBoss: false };
      return { symbol: '.', color: `${getDepthColor('floor')} / 0.4`, name: 'Floor', isBoss: false };
    }

    // Visible
    if (cell.type === 'wall') return { symbol: '#', color: getDepthColor('wall'), name: 'Wall', isBoss: false };
    if (cell.type === 'stairs') return { symbol: '>', color: 'hsl(var(--secondary))', name: 'Stairs Down', isBoss: false };
    return { symbol: '.', color: getDepthColor('floor'), name: 'Floor', isBoss: false };
  };

  return (
    <div className="relative bg-card border border-border rounded-sm p-1 inline-block">
      {/* Torch glow around player */}
      <div 
        className="absolute torch-glow-pulse pointer-events-none rounded-full"
        style={{
          left: `${player.position.x * 1 + 0.5}rem`,
          top: `${player.position.y * 1 + 0.5}rem`,
          width: '4rem',
          height: '4rem',
          transform: 'translate(-50%, -50%)',
          background: `radial-gradient(circle, hsl(var(--torch-glow) / 0.3) 0%, transparent 70%)`,
        }}
      />
      
      <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${grid[0].length}, 1rem)` }}>
        {grid.map((row, y) =>
          row.map((_, x) => {
            const content = getCellContent(x, y);
            const isVisible = grid[y][x].visible;
            const isPlayer = player.position.x === x && player.position.y === y;
            const distanceFromPlayer = Math.sqrt(
              Math.pow(x - player.position.x, 2) + Math.pow(y - player.position.y, 2)
            );
            const brightness = isVisible ? Math.max(0.4, 1 - distanceFromPlayer / 8) : 0.3;
            
            return (
              <div
                key={`${x}-${y}`}
                className={`w-4 h-4 flex items-center justify-center text-xs pixel-text transition-all relative ${
                  isPlayer ? 'torch-flicker' : ''
                } ${content.isBoss ? 'boss-glow' : ''}`}
                style={{ 
                  color: content.color,
                  opacity: isVisible ? brightness : 0.3,
                  fontSize: content.isBoss ? '1.2rem' : undefined,
                  fontWeight: content.isBoss ? 'bold' : undefined,
                }}
                title={content.name}
              >
                {content.isBoss && (
                  <div className="absolute inset-0 animate-pulse" style={{
                    background: `radial-gradient(circle, ${content.color} 0%, transparent 70%)`,
                    opacity: 0.3,
                  }} />
                )}
                <span className="relative z-10">{content.symbol}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
