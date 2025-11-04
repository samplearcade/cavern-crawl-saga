import { Button } from '@/components/ui/button';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

interface GameControlsProps {
  onMove: (dx: number, dy: number) => void;
  onDescend: () => void;
  canDescend: boolean;
  gameOver: boolean;
}

export const GameControls = ({ onMove, onDescend, canDescend, gameOver }: GameControlsProps) => {
  if (gameOver) return null;

  return (
    <div className="bg-card border-2 border-border rounded-sm p-4 space-y-3">
      <h3 className="text-sm font-bold pixel-text text-center text-muted-foreground">Controls</h3>
      
      <div className="grid grid-cols-3 gap-2">
        <div />
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(0, -1)}
          className="w-full aspect-square"
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
        <div />
        
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(-1, 0)}
          className="w-full aspect-square"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(0, 0)}
          className="w-full aspect-square pixel-text"
        >
          .
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(1, 0)}
          className="w-full aspect-square"
        >
          <ArrowRight className="h-4 w-4" />
        </Button>
        
        <div />
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onMove(0, 1)}
          className="w-full aspect-square"
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
        <div />
      </div>

      <Button
        onClick={onDescend}
        disabled={!canDescend}
        className="w-full"
        variant="default"
      >
        Descend (↓)
      </Button>

      <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-border">
        <div>• Arrow keys or buttons to move</div>
        <div>• Attack monsters by walking into them</div>
        <div>• Find stairs (›) to descend deeper</div>
      </div>
    </div>
  );
};
