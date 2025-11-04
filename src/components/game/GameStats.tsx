import { Player } from '@/types/game';
import { Progress } from '@/components/ui/progress';

interface GameStatsProps {
  player: Player;
  depth: number;
  turn: number;
}

export const GameStats = ({ player, depth, turn }: GameStatsProps) => {
  const hpPercent = (player.hp / player.maxHp) * 100;
  const xpPercent = (player.xp / player.xpToNextLevel) * 100;

  return (
    <div className="bg-card border-2 border-border rounded-sm p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold pixel-text text-primary">{player.name}</h2>
        <div className="text-sm text-muted-foreground">Turn {turn}</div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1">Level</div>
          <div className="text-2xl font-bold pixel-text text-secondary">{player.level}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1">Depth</div>
          <div className="text-2xl font-bold pixel-text text-accent">{depth}</div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-muted-foreground">Health</span>
          <span className="font-bold" style={{ color: 'hsl(var(--health))' }}>
            {player.hp}/{player.maxHp}
          </span>
        </div>
        <Progress value={hpPercent} className="h-2 glow-health" />
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-muted-foreground">Experience</span>
          <span className="font-bold" style={{ color: 'hsl(var(--experience))' }}>
            {player.xp}/{player.xpToNextLevel}
          </span>
        </div>
        <Progress value={xpPercent} className="h-2" />
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
        <div className="text-center">
          <div className="text-xs text-muted-foreground">Attack</div>
          <div className="text-lg font-bold pixel-text text-accent">{player.attack}</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-muted-foreground">Defense</div>
          <div className="text-lg font-bold pixel-text text-primary">{player.defense}</div>
        </div>
      </div>
    </div>
  );
};
