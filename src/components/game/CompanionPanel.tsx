import { Companion, COMPANION_RARITY_BG, MAX_COMPANIONS } from '@/types/companion';
import { calculateCompanionBonuses } from '@/utils/companionLogic';
import { Card } from '@/components/ui/card';

interface CompanionPanelProps {
  companions: Companion[];
  isOpen: boolean;
  onClose: () => void;
}

export const CompanionPanel = ({ companions, isOpen, onClose }: CompanionPanelProps) => {
  if (!isOpen) return null;
  
  const bonuses = calculateCompanionBonuses(companions);
  const hasAnyBonus = Object.values(bonuses).some(v => v > 0);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <Card 
        className="bg-card/95 border border-primary p-4 max-w-sm w-full backdrop-blur-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center text-lg font-bold pixel-text text-primary mb-3">
          🐾 Forest Companions
        </div>
        
        <div className="text-xs text-muted-foreground text-center mb-3">
          {companions.length}/{MAX_COMPANIONS} companions following you
        </div>
        
        {/* Companion List */}
        <div className="space-y-2 mb-4">
          {companions.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground text-sm">
              No companions yet. Rescue creatures you find in the caves!
            </div>
          ) : (
            companions.map(companion => (
              <div 
                key={companion.id}
                className={`p-2 rounded border ${COMPANION_RARITY_BG[companion.rarity]}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{companion.icon}</span>
                  <div className="flex-1">
                    <div className="font-bold text-sm pixel-text text-foreground">
                      {companion.name}
                    </div>
                    <div className="text-xs text-green-400">
                      {companion.ability.description}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        
        {/* Empty Slots */}
        {companions.length < MAX_COMPANIONS && (
          <div className="flex gap-2 justify-center mb-4">
            {Array.from({ length: MAX_COMPANIONS - companions.length }).map((_, i) => (
              <div 
                key={i}
                className="w-12 h-12 rounded border-2 border-dashed border-muted flex items-center justify-center"
              >
                <span className="text-muted-foreground text-lg">?</span>
              </div>
            ))}
          </div>
        )}
        
        {/* Active Bonuses Summary */}
        {hasAnyBonus && (
          <div className="border-t border-border pt-3 mt-3">
            <div className="text-xs font-bold text-muted-foreground mb-2">ACTIVE BONUSES</div>
            <div className="grid grid-cols-2 gap-1 text-xs">
              {bonuses.attack > 0 && (
                <div className="text-orange-400">⚔️ +{bonuses.attack} Attack</div>
              )}
              {bonuses.defense > 0 && (
                <div className="text-blue-400">🛡️ +{bonuses.defense} Defense</div>
              )}
              {bonuses.maxHp > 0 && (
                <div className="text-red-400">❤️ +{bonuses.maxHp} Max HP</div>
              )}
              {bonuses.magic > 0 && (
                <div className="text-purple-400">✨ +{bonuses.magic} Magic</div>
              )}
              {bonuses.xpBonus > 0 && (
                <div className="text-yellow-400">📚 +{bonuses.xpBonus}% XP</div>
              )}
              {bonuses.itemFind > 0 && (
                <div className="text-green-400">🍀 +{bonuses.itemFind}% Items</div>
              )}
              {bonuses.dodge > 0 && (
                <div className="text-cyan-400">💨 +{bonuses.dodge}% Dodge</div>
              )}
              {bonuses.vision > 0 && (
                <div className="text-amber-400">👁️ +{bonuses.vision} Vision</div>
              )}
            </div>
          </div>
        )}
        
        <div className="text-[10px] text-center text-muted-foreground mt-3 pt-2 border-t border-border">
          Click anywhere to close
        </div>
      </Card>
    </div>
  );
};
