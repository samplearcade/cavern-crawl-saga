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
      <Card className="bg-card/95 border-2 border-primary p-4 space-y-2 backdrop-blur-sm" onClick={(e) => e.stopPropagation()}>
        <div className="text-center text-lg font-bold pixel-text text-primary mb-2">
          Character Stats
        </div>
        
        <div className="space-y-1 text-sm pixel-text">
          <div className="flex justify-between gap-6">
            <span className="text-muted-foreground">Attack:</span>
            <span className="text-foreground">{player.attack}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-muted-foreground">Defense:</span>
            <span className="text-foreground">{player.defense}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-muted-foreground">Max HP:</span>
            <span className="text-foreground">{player.maxHp}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-muted-foreground">XP to Next:</span>
            <span className="text-foreground">{player.xpToNextLevel - player.xp}</span>
          </div>
        </div>
        
        <div className="text-xs text-center text-muted-foreground mt-3 pt-2 border-t border-border">
          Click anywhere to close
        </div>
      </Card>
    </div>
  );
};