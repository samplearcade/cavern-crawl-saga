import { Equipment, PlayerEquipment, Inventory, RARITY_BG_CLASSES, RARITY_COLORS, EquipmentStats, InventoryItem, Consumable, isEquipment, isConsumable } from '@/types/equipment';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { X, ArrowUp, ArrowDown, Sparkles } from 'lucide-react';

interface InventoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: Inventory;
  equipment: PlayerEquipment;
  onEquip: (item: Equipment) => void;
  onUnequip: (slot: keyof PlayerEquipment) => void;
  onDiscard: (item: InventoryItem) => void;
  onUseConsumable: (item: Consumable) => void;
}

// Calculate total stat value for comparison
const calculateTotalStats = (stats: EquipmentStats): number => {
  return (stats.attack || 0) + (stats.defense || 0) + (stats.maxHp || 0);
};

// Compare item to currently equipped item in the same slot
const compareToEquipped = (item: Equipment, equipment: PlayerEquipment): 'better' | 'worse' | 'equal' => {
  const equippedItem = equipment[item.slot];
  if (!equippedItem) return 'better'; // Any item is better than nothing
  
  const itemValue = calculateTotalStats(item.stats);
  const equippedValue = calculateTotalStats(equippedItem.stats);
  
  if (itemValue > equippedValue) return 'better';
  if (itemValue < equippedValue) return 'worse';
  return 'equal';
};

// Equipment slot component
const EquipmentSlot = ({ 
  item, 
  onClick, 
  size = 'normal',
}: { 
  item: Equipment | null; 
  onClick?: () => void;
  size?: 'normal' | 'large';
}) => {
  const sizeClasses = size === 'large' ? 'w-12 h-12 text-xl' : 'w-10 h-10 text-lg';
  
  if (!item) {
    return (
      <div className={`${sizeClasses} border-2 border-dashed border-muted-foreground/30 rounded flex items-center justify-center text-muted-foreground/50`}>
        ?
      </div>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClick}
            className={`${sizeClasses} border-2 rounded flex items-center justify-center cursor-pointer hover:scale-105 transition-transform ${RARITY_BG_CLASSES[item.rarity]}`}
          >
            {item.icon}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-48">
          <div className="space-y-1">
            <div className="font-bold" style={{ color: RARITY_COLORS[item.rarity] }}>
              {item.name}
            </div>
            <div className="text-xs text-muted-foreground capitalize">{item.rarity} {item.slot}</div>
            <div className="text-xs space-y-0.5">
              {item.stats.attack && <div className="text-red-400">+{item.stats.attack} Attack</div>}
              {item.stats.defense && <div className="text-blue-400">+{item.stats.defense} Defense</div>}
              {item.stats.maxHp && <div className="text-green-400">+{item.stats.maxHp} Max HP</div>}
            </div>
            <div className="text-[10px] text-muted-foreground italic">{item.description}</div>
            <div className="text-xs text-yellow-400">Discard: +{item.xpValue} XP</div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Inventory item slot component (handles both equipment and consumables)
const InventorySlot = ({ 
  item, 
  onClick, 
  onDiscard,
  onUse,
  showDiscard = false,
  comparison,
  isConsumableItem = false,
}: { 
  item: InventoryItem | null; 
  onClick?: () => void;
  onDiscard?: () => void;
  onUse?: () => void;
  showDiscard?: boolean;
  comparison?: 'better' | 'worse' | 'equal';
  isConsumableItem?: boolean;
}) => {
  const sizeClasses = 'w-10 h-10 text-lg';
  
  if (!item) {
    return (
      <div className={`${sizeClasses} border-2 border-dashed border-muted-foreground/30 rounded flex items-center justify-center text-muted-foreground/50`}>
        ?
      </div>
    );
  }

  const getConsumableDescription = (consumable: Consumable) => {
    switch (consumable.consumableType) {
      case 'health_potion':
      case 'greater_health_potion':
        return `Restores ${consumable.effectValue} HP`;
      case 'mana_potion':
      case 'greater_mana_potion':
        return `Restores ${consumable.effectValue} Mana`;
      default:
        return consumable.description;
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="relative group">
            <button
              onClick={onClick}
              className={`${sizeClasses} border-2 rounded flex items-center justify-center cursor-pointer hover:scale-105 transition-transform ${RARITY_BG_CLASSES[item.rarity]} ${isConsumableItem ? 'ring-1 ring-primary/50' : ''}`}
            >
              {item.icon}
            </button>
            {/* Consumable use indicator */}
            {isConsumableItem && onUse && (
              <button
                onClick={(e) => { e.stopPropagation(); onUse(); }}
                className="absolute -bottom-1 -left-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                title="Use"
              >
                <Sparkles className="w-2.5 h-2.5 text-primary-foreground" />
              </button>
            )}
            {/* Comparison arrow indicator (only for equipment) */}
            {comparison && comparison !== 'equal' && !isConsumableItem && (
              <div 
                className={`absolute -top-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center ${
                  comparison === 'better' ? 'bg-green-500' : 'bg-red-500'
                }`}
              >
                {comparison === 'better' ? (
                  <ArrowUp className="w-3 h-3 text-white" />
                ) : (
                  <ArrowDown className="w-3 h-3 text-white" />
                )}
              </div>
            )}
            {showDiscard && onDiscard && (
              <button
                onClick={(e) => { e.stopPropagation(); onDiscard(); }}
                className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3 text-destructive-foreground" />
              </button>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-48">
          <div className="space-y-1">
            <div className="font-bold" style={{ color: RARITY_COLORS[item.rarity] }}>
              {item.name}
            </div>
            {isEquipment(item) ? (
              <>
                <div className="text-xs text-muted-foreground capitalize">{item.rarity} {item.slot}</div>
                <div className="text-xs space-y-0.5">
                  {item.stats.attack && <div className="text-red-400">+{item.stats.attack} Attack</div>}
                  {item.stats.defense && <div className="text-blue-400">+{item.stats.defense} Defense</div>}
                  {item.stats.maxHp && <div className="text-green-400">+{item.stats.maxHp} Max HP</div>}
                </div>
              </>
            ) : isConsumable(item) ? (
              <>
                <div className="text-xs text-muted-foreground capitalize">{item.rarity} Consumable</div>
                <div className="text-xs text-primary">{getConsumableDescription(item)}</div>
              </>
            ) : null}
            <div className="text-[10px] text-muted-foreground italic">{item.description}</div>
            <div className="text-xs text-yellow-400">Discard: +{item.xpValue} XP</div>
            {isConsumableItem && <div className="text-xs text-primary">Click to use</div>}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export const InventoryPanel = ({
  isOpen,
  onClose,
  inventory,
  equipment,
  onEquip,
  onUnequip,
  onDiscard,
  onUseConsumable,
}: InventoryPanelProps) => {
  if (!isOpen) return null;

  const handleItemClick = (item: InventoryItem) => {
    if (isEquipment(item)) {
      onEquip(item);
    } else if (isConsumable(item)) {
      onUseConsumable(item);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <Card 
        className="bg-card/95 border border-primary p-4 space-y-3 backdrop-blur-sm min-w-[280px] max-w-[320px]" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b border-border pb-2">
          <h2 className="text-sm font-bold pixel-text text-primary">Equipment & Inventory</h2>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Equipped Items */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Equipped</h3>
          <div className="flex gap-3 justify-center">
            <div className="flex flex-col items-center gap-1">
              <EquipmentSlot 
                item={equipment.weapon} 
                onClick={() => equipment.weapon && onUnequip('weapon')}
                size="large"
              />
              <span className="text-[10px] text-muted-foreground">Weapon</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <EquipmentSlot 
                item={equipment.armor} 
                onClick={() => equipment.armor && onUnequip('armor')}
                size="large"
              />
              <span className="text-[10px] text-muted-foreground">Armor</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <EquipmentSlot 
                item={equipment.accessory} 
                onClick={() => equipment.accessory && onUnequip('accessory')}
                size="large"
              />
              <span className="text-[10px] text-muted-foreground">Accessory</span>
            </div>
          </div>
        </div>

        {/* Inventory */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Inventory ({inventory.items.length}/{inventory.maxSlots})
          </h3>
          <div className="grid grid-cols-5 gap-2 min-h-[90px]">
            {Array.from({ length: inventory.maxSlots }).map((_, i) => {
              const item = inventory.items[i];
              const isConsumableItem = item ? isConsumable(item) : false;
              const comparison = item && isEquipment(item) ? compareToEquipped(item, equipment) : undefined;
              return (
                <InventorySlot
                  key={i}
                  item={item || null}
                  onClick={() => item && handleItemClick(item)}
                  onDiscard={() => item && onDiscard(item)}
                  onUse={() => item && isConsumable(item) && onUseConsumable(item)}
                  showDiscard={!!item}
                  comparison={comparison}
                  isConsumableItem={isConsumableItem}
                />
              );
            })}
          </div>
        </div>

        <div className="text-[10px] text-center text-muted-foreground pt-1 border-t border-border space-y-0.5">
          <p>Click equipped item to unequip</p>
          <p>Click inventory item to equip/use</p>
          <p className="text-yellow-400/70">Hover X to discard for XP</p>
        </div>
      </Card>
    </div>
  );
};