import { useState } from 'react';
import { Player } from '@/types/game';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Minus, Plus, Check } from 'lucide-react';

interface StatAllocationProps {
  player: Player;
  onAllocate: (stat: 'attack' | 'defense' | 'maxHp' | 'magic') => void;
  onClose: () => void;
}

type StatKey = 'attack' | 'defense' | 'maxHp' | 'magic';

interface StatDraft {
  attack: number;
  defense: number;
  maxHp: number;
  magic: number;
}

const STAT_CONFIG: { key: StatKey; icon: string; label: string; previewBonus: number }[] = [
  { key: 'attack', icon: '⚔️', label: 'Attack', previewBonus: 1 },
  { key: 'defense', icon: '🛡️', label: 'Defense', previewBonus: 1 },
  { key: 'maxHp', icon: '❤️', label: 'Max HP', previewBonus: 3 },
  { key: 'magic', icon: '✨', label: 'Magic', previewBonus: 2 },
];

export const StatAllocation = ({ player, onAllocate, onClose }: StatAllocationProps) => {
  const [draft, setDraft] = useState<StatDraft>({ attack: 0, defense: 0, maxHp: 0, magic: 0 });

  if (player.statPoints <= 0) return null;

  const totalAllocated = draft.attack + draft.defense + draft.maxHp + draft.magic;
  const remaining = player.statPoints - totalAllocated;

  const addPoint = (stat: StatKey) => {
    if (remaining <= 0) return;
    setDraft(prev => ({ ...prev, [stat]: prev[stat] + 1 }));
  };

  const removePoint = (stat: StatKey) => {
    if (draft[stat] <= 0) return;
    setDraft(prev => ({ ...prev, [stat]: prev[stat] - 1 }));
  };

  const handleAccept = () => {
    for (const { key } of STAT_CONFIG) {
      for (let i = 0; i < draft[key]; i++) {
        onAllocate(key);
      }
    }
    if (remaining > 0) {
      onClose();
    }
  };

  const getPreviewValue = (stat: StatKey) => {
    const config = STAT_CONFIG.find(s => s.key === stat)!;
    const base = stat === 'magic' ? player.baseMagic : player[stat];
    return base + draft[stat] * config.previewBonus;
  };

  const getCurrentValue = (stat: StatKey) => {
    return stat === 'magic' ? player.baseMagic : player[stat];
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <Card className="bg-card/95 border-2 border-primary p-4 space-y-3 backdrop-blur-sm max-w-xs w-full">
        <div className="text-center text-sm font-bold pixel-text text-primary">
          Level Up!
        </div>

        <div className="text-center text-xs pixel-text text-secondary">
          {remaining} point{remaining !== 1 ? 's' : ''} remaining
        </div>

        <div className="space-y-2">
          {STAT_CONFIG.map(({ key, icon, label }) => {
            const current = getCurrentValue(key);
            const preview = getPreviewValue(key);
            const allocated = draft[key];

            return (
              <div
                key={key}
                className="flex items-center gap-2 px-2 py-1.5 rounded-md border border-border bg-background/50"
              >
                <span className="text-sm w-5 text-center">{icon}</span>
                <span className="text-xs pixel-text flex-1">{label}</span>

                <span className="text-xs text-muted-foreground font-mono w-16 text-right">
                  {current}
                  {allocated > 0 && (
                    <span className="text-primary"> → {preview}</span>
                  )}
                </span>

                <Button
                  variant="outline"
                  size="icon"
                  className="h-6 w-6"
                  disabled={allocated <= 0}
                  onClick={() => removePoint(key)}
                >
                  <Minus className="h-3 w-3" />
                </Button>

                <span className="text-xs font-bold w-4 text-center text-primary">
                  {allocated}
                </span>

                <Button
                  variant="outline"
                  size="icon"
                  className="h-6 w-6"
                  disabled={remaining <= 0}
                  onClick={() => addPoint(key)}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 mt-2">
          <Button
            onClick={handleAccept}
            className="flex-1 text-xs pixel-text"
            disabled={totalAllocated === 0}
          >
            <Check className="h-3 w-3 mr-1" />
            Accept
          </Button>
          <Button
            onClick={onClose}
            className="text-xs pixel-text"
            variant="ghost"
            size="sm"
          >
            Later
          </Button>
        </div>
      </Card>
    </div>
  );
};
