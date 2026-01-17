import { Button } from '@/components/ui/button';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, MoveUpRight, MoveUpLeft, MoveDownRight, MoveDownLeft } from 'lucide-react';

interface GameControlsProps {
  onMove: (dx: number, dy: number) => void;
  onDescend: () => void;
  canDescend: boolean;
  gameOver: boolean;
}

export const GameControls = ({ onMove, onDescend, canDescend, gameOver }: GameControlsProps) => {
  if (gameOver) return null;

  return (
    <div className="bg-card border border-border rounded-sm p-2 space-y-2">
      <h3 className="text-[10px] font-bold pixel-text text-center text-muted-foreground">Controls</h3>
      
      <div className="grid grid-cols-3 gap-1">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(-1, -1)}
          className="w-7 h-7 p-0"
        >
          <MoveUpLeft className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(0, -1)}
          className="w-7 h-7 p-0"
        >
          <ArrowUp className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(1, -1)}
          className="w-7 h-7 p-0"
        >
          <MoveUpRight className="h-3 w-3" />
        </Button>
        
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(-1, 0)}
          className="w-7 h-7 p-0"
        >
          <ArrowLeft className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(0, 0)}
          className="w-7 h-7 p-0 pixel-text text-xs"
        >
          .
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(1, 0)}
          className="w-7 h-7 p-0"
        >
          <ArrowRight className="h-3 w-3" />
        </Button>
        
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(-1, 1)}
          className="w-7 h-7 p-0"
        >
          <MoveDownLeft className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(0, 1)}
          className="w-7 h-7 p-0"
        >
          <ArrowDown className="h-3 w-3" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(1, 1)}
          className="w-7 h-7 p-0"
        >
          <MoveDownRight className="h-3 w-3" />
        </Button>
      </div>

      <Button
        onClick={onDescend}
        disabled={!canDescend}
        className="w-full h-6 text-[10px]"
        variant="default"
      >
        Descend (↓)
      </Button>

      <div className="text-[9px] text-muted-foreground space-y-0.5 pt-1.5 border-t border-border">
        <div>• Arrow keys (diagonal too!)</div>
        <div>• Walk into monsters</div>
        <div>• Space = Cast magic</div>
        <div>• Find stairs (›)</div>
      </div>
    </div>
  );
};
