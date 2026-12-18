import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  MetaProgression, 
  RunStats, 
  META_UPGRADES, 
  MetaUpgrade 
} from '@/types/metaProgression';
import { getUpgradeCost, purchaseUpgrade } from '@/utils/metaProgression';
import { Skull, TrendingUp, Shield, Sword, Heart, Sparkles, ArrowUp, Nut } from 'lucide-react';

interface DeathScreenProps {
  runStats: RunStats;
  acornsEarned: number;
  meta: MetaProgression;
  newTip: string | null;
  onRestart: (meta: MetaProgression) => void;
  onMetaUpdate: (meta: MetaProgression) => void;
}

const UpgradeCard = ({ 
  upgrade, 
  currentLevel, 
  acorns, 
  onPurchase 
}: { 
  upgrade: MetaUpgrade; 
  currentLevel: number; 
  acorns: number;
  onPurchase: () => void;
}) => {
  const isMaxed = currentLevel >= upgrade.maxLevel;
  const cost = getUpgradeCost(upgrade.id, currentLevel);
  const canAfford = acorns >= cost;
  
  return (
    <div className={`
      p-3 rounded-lg border-2 transition-all
      ${isMaxed 
        ? 'bg-amber-900/30 border-amber-600/50' 
        : canAfford 
          ? 'bg-stone-800/60 border-amber-500/50 hover:border-amber-400 hover:bg-stone-700/60 cursor-pointer' 
          : 'bg-stone-900/40 border-stone-600/30 opacity-60'
      }
    `}
    onClick={() => !isMaxed && canAfford && onPurchase()}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{upgrade.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-amber-100 truncate">{upgrade.name}</h4>
            {isMaxed ? (
              <span className="text-xs bg-amber-600/40 text-amber-200 px-2 py-0.5 rounded-full shrink-0">
                MAX
              </span>
            ) : (
              <span className={`text-sm font-mono shrink-0 flex items-center gap-1 ${canAfford ? 'text-amber-400' : 'text-stone-500'}`}>
                <Nut className="w-3 h-3" />
                {cost}
              </span>
            )}
          </div>
          <p className="text-xs text-stone-400 mt-0.5">{upgrade.description}</p>
          <div className="mt-2 flex items-center gap-2">
            <Progress 
              value={(currentLevel / upgrade.maxLevel) * 100} 
              className="h-1.5 bg-stone-700"
            />
            <span className="text-xs text-stone-500 shrink-0">
              {currentLevel}/{upgrade.maxLevel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DeathScreen = ({ 
  runStats, 
  acornsEarned, 
  meta, 
  newTip,
  onRestart,
  onMetaUpdate
}: DeathScreenProps) => {
  const [localMeta, setLocalMeta] = useState(meta);
  
  const handlePurchase = (upgradeId: string) => {
    const newMeta = purchaseUpgrade(localMeta, upgradeId);
    if (newMeta) {
      setLocalMeta(newMeta);
      onMetaUpdate(newMeta);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'stats': return <TrendingUp className="w-4 h-4" />;
      case 'survival': return <Heart className="w-4 h-4" />;
      case 'combat': return <Sword className="w-4 h-4" />;
      case 'loot': return <Sparkles className="w-4 h-4" />;
      default: return null;
    }
  };
  
  const upgradesByCategory = META_UPGRADES.reduce((acc, upgrade) => {
    if (!acc[upgrade.category]) acc[upgrade.category] = [];
    acc[upgrade.category].push(upgrade);
    return acc;
  }, {} as Record<string, MetaUpgrade[]>);

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
      <div role="dialog" aria-modal="true" aria-label="Run results and upgrades" className="bg-gradient-to-b from-stone-900 to-stone-950 rounded-2xl border-2 border-red-900/50 max-w-2xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl shadow-red-900/20">
        {/* Header */}
        <div className="bg-red-950/50 p-4 text-center border-b border-red-900/30 shrink-0">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Skull className="w-10 h-10 text-red-500" />
            <h1 className="text-3xl sm:text-4xl font-bold text-red-400 tracking-wide">YOU DIED</h1>
            <Skull className="w-10 h-10 text-red-500" />
          </div>
          <p className="text-stone-400 text-sm">But the forest remembers your courage...</p>
        </div>
        
        <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Run Stats */}
        <div className="p-4 bg-stone-900/50 border-b border-stone-700/30">
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-amber-400">{runStats.depthReached}</div>
              <div className="text-xs text-stone-500">Depth</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-400">{runStats.monstersKilled}</div>
              <div className="text-xs text-stone-500">Kills</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-400">{runStats.bossesKilled}</div>
              <div className="text-xs text-stone-500">Bosses</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-400">{runStats.xpEarned}</div>
              <div className="text-xs text-stone-500">XP Gained</div>
            </div>
          </div>
          
          {/* Acorns Earned */}
          <div className="mt-4 flex items-center justify-center gap-2 bg-amber-900/30 rounded-lg p-3">
            <Nut className="w-6 h-6 text-amber-400" />
            <span className="text-lg font-bold text-amber-300">+{acornsEarned} Soul Acorns</span>
            <ArrowUp className="w-4 h-4 text-green-400" />
          </div>
          
          {/* Available Acorns */}
          <div className="mt-2 text-center text-sm text-stone-400">
            Total: <span className="text-amber-400 font-bold">{localMeta.soulAcorns}</span> Soul Acorns
          </div>
        </div>
        
        {/* Upgrade Shop */}
        <Tabs defaultValue="stats" className="flex-1">
          <div className="px-4 pt-3 border-b border-stone-700/30 bg-stone-900/30">
            <TabsList className="w-full bg-stone-800/50">
              {Object.keys(upgradesByCategory).map(category => (
                <TabsTrigger 
                  key={category} 
                  value={category}
                  className="flex items-center gap-1.5 capitalize data-[state=active]:bg-amber-900/50 data-[state=active]:text-amber-200"
                >
                  {getCategoryIcon(category)}
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          
          <ScrollArea className="h-[250px]">
            {Object.entries(upgradesByCategory).map(([category, upgrades]) => (
              <TabsContent key={category} value={category} className="p-4 space-y-2 mt-0">
                {upgrades.map(upgrade => (
                  <UpgradeCard
                    key={upgrade.id}
                    upgrade={upgrade}
                    currentLevel={localMeta.upgrades[upgrade.id] || 0}
                    acorns={localMeta.soulAcorns}
                    onPurchase={() => handlePurchase(upgrade.id)}
                  />
                ))}
              </TabsContent>
            ))}
          </ScrollArea>
        </Tabs>
        
        {/* Tip */}
        {newTip && (
          <div className="px-4 py-3 bg-blue-950/30 border-t border-blue-900/30">
            <p className="text-sm text-blue-300 text-center italic">
              💡 {newTip}
            </p>
          </div>
        )}
        </div>
        
        {/* Actions */}
        <div className="p-4 bg-stone-900/50 border-t border-stone-700/30 shrink-0">
          <Button 
            onClick={() => onRestart(localMeta)}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold py-6 text-lg rounded-xl shadow-lg shadow-amber-900/30"
          >
            🌱 Begin New Run
          </Button>
          <div className="mt-2 text-center text-xs text-stone-500">
            Run #{localMeta.totalRuns} • Best Depth: {localMeta.bestDepth} • {localMeta.totalMonstersKilled} total kills
          </div>
        </div>
      </div>
    </div>
  );
};
