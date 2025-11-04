import { GameState } from '@/types/game';

interface GameGridProps {
  gameState: GameState;
}

export const GameGrid = ({ gameState }: GameGridProps) => {
  const { grid, player, monsters } = gameState;

  const getCellContent = (x: number, y: number) => {
    // Player
    if (player.position.x === x && player.position.y === y) {
      return { symbol: player.symbol, color: player.color, name: player.name };
    }

    // Monsters
    const monster = monsters.find(m => m.position.x === x && m.position.y === y);
    if (monster && grid[y][x].visible) {
      return { symbol: monster.symbol, color: monster.color, name: monster.name };
    }

    // Terrain
    const cell = grid[y][x];
    if (!cell.explored) {
      return { symbol: ' ', color: 'hsl(var(--background))', name: 'Unknown' };
    }

    if (!cell.visible) {
      // Explored but not visible - darker
      if (cell.type === 'wall') return { symbol: '#', color: 'hsl(var(--cave-wall) / 0.5)', name: 'Wall' };
      if (cell.type === 'stairs') return { symbol: '>', color: 'hsl(var(--secondary) / 0.5)', name: 'Stairs' };
      return { symbol: '.', color: 'hsl(var(--cave-floor) / 0.5)', name: 'Floor' };
    }

    // Visible
    if (cell.type === 'wall') return { symbol: '#', color: 'hsl(var(--cave-wall))', name: 'Wall' };
    if (cell.type === 'stairs') return { symbol: '>', color: 'hsl(var(--secondary))', name: 'Stairs Down' };
    return { symbol: '.', color: 'hsl(var(--muted))', name: 'Floor' };
  };

  return (
    <div className="relative bg-card border-2 border-border rounded-sm p-2 inline-block">
      <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${grid[0].length}, 1.5rem)` }}>
        {grid.map((row, y) =>
          row.map((_, x) => {
            const content = getCellContent(x, y);
            const isVisible = grid[y][x].visible;
            return (
              <div
                key={`${x}-${y}`}
                className={`w-6 h-6 flex items-center justify-center text-sm pixel-text transition-all ${
                  isVisible ? 'opacity-100' : 'opacity-60'
                }`}
                style={{ color: content.color }}
                title={content.name}
              >
                {content.symbol}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
