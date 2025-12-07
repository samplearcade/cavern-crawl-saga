import { Player } from '@/types/game';
import { Card } from '@/components/ui/card';

interface PlayerStatsProps {
  player: Player;
  isOpen: boolean;
  onClose: () => void;
}

export const PlayerStats = ({ player, isOpen, onClose }: PlayerStatsProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <Card className="bg-card/95 border border-primary p-3 space-y-1.5 backdrop-blur-sm" onClick={(e) => e.stopPropagation()}>
        <div className="text-center text-sm font-bold pixel-text text-primary mb-1">
          Character Stats
        </div>
        
        <div className="space-y-0.5 text-xs pixel-text">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Attack:</span>
            <span className="text-foreground">{player.attack}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Defense:</span>
            <span className="text-foreground">{player.defense}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Max HP:</span>
            <span className="text-foreground">{player.maxHp}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">XP to Next:</span>
            <span className="text-foreground">{player.xpToNextLevel - player.xp}</span>
          </div>
          {player.statPoints > 0 && (
            <div className="flex justify-between gap-4 pt-1 border-t border-border mt-1">
              <span className="text-secondary">Stat Points:</span>
              <span className="text-secondary font-bold">{player.statPoints}</span>
            </div>
          )}
        </div>
        
        <div className="text-[10px] text-center text-muted-foreground mt-2 pt-1.5 border-t border-border">
          Click anywhere to close
        </div>
      </Card>
    </div>
  );
};