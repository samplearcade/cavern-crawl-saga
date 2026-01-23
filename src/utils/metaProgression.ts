import { 
  MetaProgression, 
  RunStats, 
  META_UPGRADES, 
  DEFAULT_META_PROGRESSION,
  DEATH_TIPS 
} from '@/types/metaProgression';
import { Player } from '@/types/game';
import { Consumable } from '@/types/equipment';

const STORAGE_KEY = 'caveDelver_metaProgression';

// Load meta progression from localStorage
export const loadMetaProgression = (): MetaProgression => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_META_PROGRESSION, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error('Failed to load meta progression:', e);
  }
  return { ...DEFAULT_META_PROGRESSION };
};

// Save meta progression to localStorage
export const saveMetaProgression = (meta: MetaProgression): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch (e) {
    console.error('Failed to save meta progression:', e);
  }
};

// Calculate Soul Acorns earned from a run
export const calculateRunAcorns = (stats: RunStats, meta: MetaProgression): number => {
  // Base formula inspired by Dead Cells and Hades
  let acorns = 0;
  
  // Depth bonus (main source) - exponential scaling
  acorns += Math.floor(Math.pow(stats.depthReached, 1.5) * 2);
  
  // Monster kills
  acorns += stats.monstersKilled * 1;
  
  // Boss kills (big bonus)
  acorns += stats.bossesKilled * 15;
  
  // Floor clear bonus
  acorns += stats.floorsCleared * 3;
  
  // Apply Acorn Magnet upgrade bonus
  const magnetLevel = meta.upgrades['acorn_magnet'] || 0;
  if (magnetLevel > 0) {
    const magnetBonus = META_UPGRADES.find(u => u.id === 'acorn_magnet')!.effect(magnetLevel);
    acorns = Math.floor(acorns * (1 + magnetBonus));
  }
  
  return acorns;
};

// Get the cost for the next level of an upgrade
export const getUpgradeCost = (upgradeId: string, currentLevel: number): number => {
  const upgrade = META_UPGRADES.find(u => u.id === upgradeId);
  if (!upgrade) return 0;
  
  return Math.floor(upgrade.baseCost * Math.pow(upgrade.costMultiplier, currentLevel));
};

// Purchase an upgrade
export const purchaseUpgrade = (meta: MetaProgression, upgradeId: string): MetaProgression | null => {
  const upgrade = META_UPGRADES.find(u => u.id === upgradeId);
  if (!upgrade) return null;
  
  const currentLevel = meta.upgrades[upgradeId] || 0;
  if (currentLevel >= upgrade.maxLevel) return null;
  
  const cost = getUpgradeCost(upgradeId, currentLevel);
  if (meta.soulAcorns < cost) return null;
  
  const newMeta = {
    ...meta,
    soulAcorns: meta.soulAcorns - cost,
    upgrades: {
      ...meta.upgrades,
      [upgradeId]: currentLevel + 1,
    },
  };
  
  saveMetaProgression(newMeta);
  return newMeta;
};

// Apply meta upgrades to a fresh player
export const applyMetaUpgrades = (player: Player, meta: MetaProgression): Player => {
  const upgradedPlayer = { ...player };
  
  // Heartier Acorns - Max HP
  const heartyLevel = meta.upgrades['heartier_acorns'] || 0;
  if (heartyLevel > 0) {
    const hpBonus = META_UPGRADES.find(u => u.id === 'heartier_acorns')!.effect(heartyLevel);
    upgradedPlayer.baseMaxHp += hpBonus;
    upgradedPlayer.maxHp += hpBonus;
    upgradedPlayer.hp += hpBonus;
  }
  
  // Sharper Claws - Attack
  const clawsLevel = meta.upgrades['sharper_claws'] || 0;
  if (clawsLevel > 0) {
    const attackBonus = META_UPGRADES.find(u => u.id === 'sharper_claws')!.effect(clawsLevel);
    upgradedPlayer.baseAttack += attackBonus;
    upgradedPlayer.attack += attackBonus;
  }
  
  // Thicker Fur - Defense
  const furLevel = meta.upgrades['thicker_fur'] || 0;
  if (furLevel > 0) {
    const defenseBonus = META_UPGRADES.find(u => u.id === 'thicker_fur')!.effect(furLevel);
    upgradedPlayer.baseDefense += defenseBonus;
    upgradedPlayer.defense += defenseBonus;
  }
  
  // Mystic Tail - Magic and Mana
  const tailLevel = meta.upgrades['mystic_tail'] || 0;
  if (tailLevel > 0) {
    const magicBonus = META_UPGRADES.find(u => u.id === 'mystic_tail')!.effect(tailLevel);
    upgradedPlayer.baseMagic += magicBonus;
    upgradedPlayer.maxMana += tailLevel * 5;
    upgradedPlayer.mana += tailLevel * 5;
  }
  
  // Deeper Pockets - Inventory slots
  const pocketsLevel = meta.upgrades['deeper_pockets'] || 0;
  if (pocketsLevel > 0) {
    const slotsBonus = META_UPGRADES.find(u => u.id === 'deeper_pockets')!.effect(pocketsLevel);
    upgradedPlayer.inventory = {
      ...upgradedPlayer.inventory,
      maxSlots: upgradedPlayer.inventory.maxSlots + slotsBonus,
    };
  }
  
  // Second Wind - Starting potions
  const potionLevel = meta.upgrades['second_wind'] || 0;
  if (potionLevel > 0) {
    const potions: Consumable[] = [];
    for (let i = 0; i < potionLevel; i++) {
      potions.push({
        id: `starting_potion_${i}`,
        name: 'Minor Health Potion',
        icon: '🧪',
        rarity: 'common',
        type: 'consumable',
        consumableType: 'health_potion',
        effectValue: 15,
        xpValue: 5,
        description: 'Restores 15 HP when consumed.',
      });
    }
    upgradedPlayer.inventory = {
      ...upgradedPlayer.inventory,
      items: [...potions],
    };
  }
  
  return upgradedPlayer;
};

// Get XP multiplier from Battle Wisdom upgrade
export const getXPMultiplier = (meta: MetaProgression): number => {
  const wisdomLevel = meta.upgrades['battle_wisdom'] || 0;
  if (wisdomLevel > 0) {
    return 1 + META_UPGRADES.find(u => u.id === 'battle_wisdom')!.effect(wisdomLevel);
  }
  return 1;
};

// Get potion effectiveness multiplier
export const getPotionMultiplier = (meta: MetaProgression): number => {
  const masteryLevel = meta.upgrades['potion_mastery'] || 0;
  if (masteryLevel > 0) {
    return 1 + META_UPGRADES.find(u => u.id === 'potion_mastery')!.effect(masteryLevel);
  }
  return 1;
};

// Get critical hit chance from upgrades
export const getCritChance = (meta: MetaProgression): number => {
  const critLevel = meta.upgrades['critical_eye'] || 0;
  if (critLevel > 0) {
    return META_UPGRADES.find(u => u.id === 'critical_eye')!.effect(critLevel);
  }
  return 0;
};

// Get item drop chance bonus
export const getDropChanceBonus = (meta: MetaProgression): number => {
  const luckyLevel = meta.upgrades['lucky_forager'] || 0;
  if (luckyLevel > 0) {
    return META_UPGRADES.find(u => u.id === 'lucky_forager')!.effect(luckyLevel);
  }
  return 0;
};

// Update meta progression after a run ends
export const processRunEnd = (
  meta: MetaProgression, 
  stats: RunStats
): { newMeta: MetaProgression; acornsEarned: number; newTip: string | null } => {
  const acornsEarned = calculateRunAcorns(stats, meta);
  
  // Unlock a new tip if we haven't seen them all
  let newTip: string | null = null;
  const unlockedCount = meta.unlockedTips.length;
  if (unlockedCount < DEATH_TIPS.length) {
    newTip = DEATH_TIPS[unlockedCount];
  }
  
  const newMeta: MetaProgression = {
    ...meta,
    soulAcorns: meta.soulAcorns + acornsEarned,
    totalAcornsEarned: meta.totalAcornsEarned + acornsEarned,
    totalRuns: meta.totalRuns + 1,
    bestDepth: Math.max(meta.bestDepth, stats.depthReached),
    totalMonstersKilled: meta.totalMonstersKilled + stats.monstersKilled,
    unlockedTips: newTip ? [...meta.unlockedTips, newTip] : meta.unlockedTips,
  };
  
  saveMetaProgression(newMeta);
  return { newMeta, acornsEarned, newTip };
};

// Reset all meta progression (for testing or prestige)
export const resetMetaProgression = (): MetaProgression => {
  const fresh = { ...DEFAULT_META_PROGRESSION };
  saveMetaProgression(fresh);
  return fresh;
};
