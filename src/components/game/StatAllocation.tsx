import { Player } from '@/types/game';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface StatAllocationProps {
  player: Player;
  onAllocate: (stat: 'attack' | 'defense' | 'maxHp' | 'magic') => void;
  onClose: () => void;
}

export const StatAllocation = ({ player, onAllocate, onClose }: StatAllocationProps) => {
  if (player.statPoints <= 0) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <Card className="bg-card/95 border-2 border-primary p-4 space-y-3 backdrop-blur-sm max-w-xs">
        <div className="text-center text-sm font-bold pixel-text text-primary">
          Level Up!
        </div>
        
        <div className="text-center text-xs pixel-text text-secondary">
          You have {player.statPoints} stat point{player.statPoints > 1 ? 's' : ''} to spend
        </div>

        <div className="space-y-2">
          <Button 
            onClick={() => onAllocate('attack')}
            className="w-full text-xs pixel-text"
            variant="outline"
          >
            <span className="flex justify-between w-full">
              <span>⚔️ Attack</span>
              <span className="text-muted-foreground">{player.attack} → {player.attack + 1}</span>
            </span>
          </Button>
          
          <Button 
            onClick={() => onAllocate('defense')}
            className="w-full text-xs pixel-text"
            variant="outline"
          >
            <span className="flex justify-between w-full">
              <span>🛡️ Defense</span>
              <span className="text-muted-foreground">{player.defense} → {player.defense + 1}</span>
            </span>
          </Button>
          
          <Button 
            onClick={() => onAllocate('maxHp')}
            className="w-full text-xs pixel-text"
            variant="outline"
          >
            <span className="flex justify-between w-full">
              <span>❤️ Max HP</span>
              <span className="text-muted-foreground">{player.maxHp} → {player.maxHp + 3}</span>
            </span>
          </Button>

          <Button 
            onClick={() => onAllocate('magic')}
            className="w-full text-xs pixel-text"
            variant="outline"
          >
            <span className="flex justify-between w-full">
              <span>✨ Magic</span>
              <span className="text-muted-foreground">{player.baseMagic} → {player.baseMagic + 2}</span>
            </span>
          </Button>
        </div>

        <Button 
          onClick={onClose}
          className="w-full text-xs pixel-text mt-2"
          variant="ghost"
          size="sm"
        >
          Save for later
        </Button>
      </Card>
    </div>
  );
};