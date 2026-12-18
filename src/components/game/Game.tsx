import { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Player, Monster, Direction } from '@/types/game';
import { Equipment, PlayerEquipment, InventoryItem, Consumable, isConsumable } from '@/types/equipment';
import { MetaProgression, RunStats, DEFAULT_META_PROGRESSION } from '@/types/metaProgression';
import { Companion, RescuableCompanion, MAX_COMPANIONS } from '@/types/companion';
import { Chest } from '@/types/chest';
import {
  createInitialPlayer,
  generateCave,
  generateMonsters,
  updateVisibility,
  canMoveTo,
  getMonsterAt,
  performCombat,
  gainXP,
  moveMonsters,
  equipItem,
  unequipItem,
  discardItem,
  addItemToInventory,
  castSpell,
  useConsumable,
} from '@/utils/gameLogic';
import { generateItemDrop } from '@/utils/itemDatabase';
import { 
  loadMetaProgression, 
  saveMetaProgression,
  applyMetaUpgrades, 
  processRunEnd,
  getXPMultiplier,
} from '@/utils/metaProgression';
import {
  generateRescuableCompanion,
  rescueCompanion,
  canRescueCompanion,
  getCompanionAtPosition,
  getCompanionXPMultiplier,
  getCompanionDodgeChance,
  calculateCompanionBonuses,
} from '@/utils/companionLogic';
import {
  generateChest,
  generateSecretChest,
  getChestAtPosition,
  createMimicFromChest,
  generateChestLoot,
  getChestRarityName,
} from '@/utils/chestLogic';
import { CHEST_RARITY_COLORS } from '@/types/chest';
import { lockSecretRoom, revealSecretRoom } from '@/utils/secretRoomLogic';
import { GameGrid } from './GameGrid';
import { MessageLog } from './MessageLog';
import { PlayerStats } from './PlayerStats';
import { StatAllocation } from './StatAllocation';
import { InventoryPanel } from './InventoryPanel';
import { CompanionPanel } from './CompanionPanel';
import { DeathScreen } from './DeathScreen';
import { Minimap } from './Minimap';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export const Game = () => {
  const [statsOpen, setStatsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [companionsOpen, setCompanionsOpen] = useState(false);
  const [showStatAllocation, setShowStatAllocation] = useState(false);
  const [spellEffect, setSpellEffect] = useState<{ active: boolean; timestamp: number }>({ active: false, timestamp: 0 });
  
  // Meta progression state
  const [metaProgression, setMetaProgression] = useState<MetaProgression>(() => loadMetaProgression());
  const [showDeathScreen, setShowDeathScreen] = useState(false);
  const [deathStats, setDeathStats] = useState<{ runStats: RunStats; acornsEarned: number; newTip: string | null } | null>(null);
  
  // Companion system state
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [rescuableCompanions, setRescuableCompanions] = useState<RescuableCompanion[]>([]);
  
  // Run stats tracking
  const runStatsRef = useRef<RunStats>({
    depthReached: 0,
    monstersKilled: 0,
    bossesKilled: 0,
    floorsCleared: 0,
    damageDealt: 0,
    damageTaken: 0,
    itemsCollected: 0,
    turnsPlayed: 0,
    xpEarned: 0,
  });
  
  const [gameState, setGameState] = useState<GameState>(() => {
    const meta = loadMetaProgression();
    const basePlayer = createInitialPlayer();
    const player = applyMetaUpgrades(basePlayer, meta);
    // Start at depth 0 (surface)
    const { grid, secretRoom } = generateCave(0);
    const monsters: Monster[] = []; // No monsters on surface
    
    return {
      player,
      monsters,
      grid, // Surface is fully visible
      depth: 0,
      gameOver: false,
      message: '',
      turn: 0,
      initialMonsterCount: 0,
      floorCleared: true, // No monsters to clear on surface
      hiddenStairPos: undefined,
      secretRoom,
    };
  });

  // Initialize the surface chest from the same generated room as the game state.
  const [chests, setChests] = useState<Chest[]>(() => [
    generateSecretChest(gameState.secretRoom.chestPosition),
  ]);

  const [messages, setMessages] = useState<string[]>([]);

  const addMessage = useCallback((msg: string) => {
    setMessages(prev => [...prev, msg].slice(-50));
  }, []);

  // Audio context for ambient sounds and music
  useEffect(() => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    const playAmbientSound = (depth: number) => {
      // Create ambient drip sound
      const createDrip = () => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.frequency.setValueAtTime(800, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.1);
        gain.gain.setValueAtTime(0.05, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.3);
      };
      
      // Random drips
      const dripInterval = setInterval(() => {
        if (Math.random() < 0.3) createDrip();
      }, 3000 + Math.random() * 2000);
      
      // Background music - deeper = lower pitch
      const musicOsc = audioContext.createOscillator();
      const musicGain = audioContext.createGain();
      const filter = audioContext.createBiquadFilter();
      
      musicOsc.connect(filter);
      filter.connect(musicGain);
      musicGain.connect(audioContext.destination);
      
      musicOsc.type = 'sine';
      const basePitch = 110 - (depth * 5); // Gets lower with depth
      musicOsc.frequency.setValueAtTime(basePitch, audioContext.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, audioContext.currentTime);
      musicGain.gain.setValueAtTime(0.02, audioContext.currentTime);
      
      musicOsc.start();
      
      return () => {
        clearInterval(dripInterval);
        musicOsc.stop();
      };
    };
    
    const cleanup = playAmbientSound(gameState.depth);
    
    return () => {
      cleanup();
      audioContext.close();
    };
  }, [gameState.depth]);

  const getDirection = (dx: number, dy: number): Direction => {
    if (dx === 0 && dy === -1) return 'up';
    if (dx === 0 && dy === 1) return 'down';
    if (dx === -1 && dy === 0) return 'left';
    if (dx === 1 && dy === 0) return 'right';
    if (dx === -1 && dy === -1) return 'up-left';
    if (dx === 1 && dy === -1) return 'up-right';
    if (dx === -1 && dy === 1) return 'down-left';
    if (dx === 1 && dy === 1) return 'down-right';
    return 'down';
  };

  const handleMove = useCallback((dx: number, dy: number) => {
    if (gameState.gameOver) return;

    setGameState(prev => {
      const newPos = {
        x: prev.player.position.x + dx,
        y: prev.player.position.y + dy,
      };

      // Update direction regardless of whether move succeeds
      const newDirection = (dx !== 0 || dy !== 0) ? getDirection(dx, dy) : prev.player.direction;

      // Only a movement attempt into this exact, ordinary-looking block opens it.
      const targetCell = prev.grid[newPos.y]?.[newPos.x];
      const room = prev.secretRoom;
      if (targetCell?.isSecretWall && !room.revealed && !room.locked &&
          newPos.x === room.entrance.x && newPos.y === room.entrance.y &&
          (dx !== 0 || dy !== 0)) {
        const revealedGrid = revealSecretRoom(prev.grid, room);
        addMessage('🗝️ The wall gives way! You discovered a hidden treasure room.');
        return {
          ...prev,
          player: { ...prev.player, position: newPos, direction: newDirection },
          grid: updateVisibility(revealedGrid, newPos, prev.depth),
          secretRoom: { ...room, revealed: true },
          turn: prev.turn + 1,
        };
      }

      // Check if can move
      if (!canMoveTo(newPos, prev.grid, prev.player.position)) {
        // Still update direction even if can't move
        return {
          ...prev,
          player: { ...prev.player, direction: newDirection }
        };
      }

      // Check for monster at new position
      const monster = getMonsterAt(newPos, prev.monsters);
      if (monster) {
        console.log(`[COMBAT INITIATED] Player attacking ${monster.name} at (${monster.position.x}, ${monster.position.y})`);
        console.log(`[MONSTER STATS] HP: ${monster.hp}/${monster.maxHp}, XP Reward: ${monster.xpReward}`);
        
        // Player attacks monster (player stays in current position)
        const attackResult = performCombat(prev.player, monster);
        addMessage(attackResult.message);

        // Update monster with new HP
        const updatedMonster = attackResult.updatedDefender as Monster;
        console.log(`[MONSTER UPDATED] ${updatedMonster.name} HP: ${updatedMonster.hp}/${updatedMonster.maxHp}`);
        
        let updatedMonsters = prev.monsters.map(m =>
          m.id === monster.id ? updatedMonster : m
        );

        // Check if monster died
        if (attackResult.defenderDefeated) {
          console.log(`[MONSTER DEFEATED] ${monster.name} defeated! Awarding ${monster.xpReward} XP`);
          console.log(`[PLAYER XP BEFORE] ${prev.player.xp}/${prev.player.xpToNextLevel} (Level ${prev.player.level})`);
          addMessage(`${monster.name} is defeated! (+${monster.xpReward} XP)`);
          
          // Track run stats
          runStatsRef.current.monstersKilled++;
          runStatsRef.current.xpEarned += monster.xpReward;
          if (monster.isBoss) runStatsRef.current.bossesKilled++;
          
          // Remove defeated monster first to check floor clear
          updatedMonsters = updatedMonsters.filter(m => m.id !== monster.id);
          console.log(`[MONSTERS REMAINING] ${updatedMonsters.length} monsters left`);
          
          // Check for item drop
          let playerWithItem = prev.player;
          const droppedItem = generateItemDrop(prev.depth, monster.isBoss);
          if (droppedItem) {
            const addResult = addItemToInventory(prev.player, droppedItem);
            if (addResult.success) {
              playerWithItem = addResult.player;
              addMessage(`💎 ${monster.name} dropped ${droppedItem.name}!`);
              toast.success(`Item dropped!`, {
                description: `${droppedItem.icon} ${droppedItem.name} added to inventory`,
              });
            } else {
              addMessage(`💎 ${droppedItem.name} dropped but inventory is full!`);
              toast.error('Inventory full!', {
                description: `${droppedItem.name} was lost`,
              });
            }
          }
          
          // Calculate total XP including floor clear bonus
          let totalXp = monster.xpReward;
          let floorCleared = prev.floorCleared;
          
          // Check for floor clear bonus
          let updatedGrid = prev.grid;
          let hiddenStairPos = prev.hiddenStairPos;
          let secretRoom = prev.secretRoom;
          
          if (updatedMonsters.length === 0 && !prev.floorCleared) {
            const floorClearBonus = Math.floor(prev.initialMonsterCount * 5 * (1 + prev.depth * 0.2));
            totalXp += floorClearBonus;
            floorCleared = true;
            addMessage(`🏆 Floor cleared! Bonus XP: +${floorClearBonus}`);
            toast.success(`Floor ${prev.depth} cleared!`, {
              description: `+${floorClearBonus} bonus XP for defeating all ${prev.initialMonsterCount} enemies!`,
            });
            
            // Reveal hidden stairs on boss floors when boss is defeated
            if (prev.hiddenStairPos && monster.isBoss) {
              updatedGrid = prev.grid.map((row, y) =>
                row.map((cell, x) => {
                  if (x === prev.hiddenStairPos!.x && y === prev.hiddenStairPos!.y) {
                    return { ...cell, type: 'stairs' as const };
                  }
                  return cell;
                })
              );
              hiddenStairPos = undefined;
              addMessage(`🚪 The stairs have been revealed! You may now descend.`);
              toast.success('Boss defeated!', {
                description: 'The path forward has been revealed!',
                duration: 5000,
              });
            }
          }

          if (monster.isBoss) {
            const locked = lockSecretRoom(updatedGrid, secretRoom);
            updatedGrid = locked.grid;
            secretRoom = locked.room;
            addMessage('🔒 A hidden chamber seals with the boss\'s defeat.');
          }
          
          // Gain XP and get updated player state
          const xpResult = gainXP(playerWithItem, totalXp);
          console.log(`[PLAYER XP AFTER] ${xpResult.player.xp}/${xpResult.player.xpToNextLevel} (Level ${xpResult.player.level})`);
          console.log(`[LEVEL UP?] ${xpResult.leveledUp}`);
          addMessage(xpResult.message);
          if (xpResult.leveledUp) {
            toast.success(xpResult.message);
            // Show stat allocation after a small delay
            setTimeout(() => setShowStatAllocation(true), 500);
          }
          
          return {
            ...prev,
            player: { ...xpResult.player, direction: newDirection },
            monsters: updatedMonsters,
            grid: updatedGrid,
            turn: prev.turn + 1,
            floorCleared,
            hiddenStairPos,
            secretRoom,
          };
        }
        
        console.log(`[MONSTER SURVIVED] ${updatedMonster.name} has ${updatedMonster.hp} HP remaining`);

        // Monster attacks back if still alive
        const counterAttack = performCombat(updatedMonster, prev.player);
        addMessage(counterAttack.message);
        
        const updatedPlayer = counterAttack.updatedDefender as Player;

        if (counterAttack.defenderDefeated) {
          addMessage('You have died!');
          toast.error('Game Over!');
          return { 
            ...prev, 
            player: updatedPlayer,
            gameOver: true 
          };
        }

        // Move monsters (player stays in current position during combat)
        const movedMonsters = moveMonsters(updatedMonsters, prev.player.position, prev.grid);
        
        return {
          ...prev,
          player: { ...updatedPlayer, direction: newDirection },
          monsters: movedMonsters,
          turn: prev.turn + 1,
        };
      }

      // Check for companion at new position (before movement)
      const companionHere = getCompanionAtPosition(newPos, rescuableCompanions);
      if (companionHere && canRescueCompanion(companions)) {
        // Rescue the companion!
        const newCompanion = rescueCompanion(companionHere, prev.depth);
        setCompanions(prev => [...prev, newCompanion]);
        setRescuableCompanions(prev => prev.filter(c => c.id !== companionHere.id));
        
        addMessage(`🐾 ${companionHere.template.rescueMessage}`);
        toast.success(`${newCompanion.icon} ${newCompanion.name} rescued!`, {
          description: newCompanion.ability.description,
          duration: 4000,
        });
      } else if (companionHere && !canRescueCompanion(companions)) {
        addMessage(`🐾 You already have ${MAX_COMPANIONS} companions. ${companionHere.template.name} scurries away...`);
        setRescuableCompanions(prev => prev.filter(c => c.id !== companionHere.id));
      }

      // Check for chest at new position
      const chestHere = getChestAtPosition(newPos, chests);
      if (chestHere && !chestHere.opened) {
        if (chestHere.isMimic) {
          // It's a mimic! Create monster and add to game state
          const mimic = createMimicFromChest(chestHere, prev.depth);
          addMessage(`⚠️ The ${getChestRarityName(chestHere.rarity)} springs to life! It's a ${mimic.name}!`);
          toast.error(`IT'S A MIMIC!`, {
            description: `The chest was a ${mimic.name} in disguise!`,
            duration: 4000,
          });
          
          // Mark chest as opened and add mimic to monsters
          setChests(prev => prev.map(c => c.id === chestHere.id ? { ...c, opened: true } : c));
          
          return {
            ...prev,
            player: { ...prev.player, direction: newDirection },
            monsters: [...prev.monsters, mimic],
            turn: prev.turn + 1,
          };
        } else {
          // Real treasure chest! Generate loot
          const loot = generateChestLoot(chestHere, prev.depth);
          const chestName = chestHere.isSecret ? 'Secret Chest' : getChestRarityName(chestHere.rarity);
          
          addMessage(`📦 You open a ${chestName}!`);
          toast.success(`${chestHere.icon} ${chestName} opened!`, {
            description: `Found ${loot.length} item${loot.length > 1 ? 's' : ''}!`,
            duration: 4000,
          });
          
          // Try to add all loot items to inventory
          let updatedPlayer = prev.player;
          let itemsAdded = 0;
          
          for (const item of loot) {
            const result = addItemToInventory(updatedPlayer, item);
            if (result.success) {
              updatedPlayer = result.player;
              itemsAdded++;
              addMessage(`  💎 Found ${item.icon} ${item.name}!`);
            } else {
              addMessage(`  ❌ ${item.name} lost - inventory full!`);
            }
          }
          
          runStatsRef.current.itemsCollected += itemsAdded;
          
          // Mark chest as opened
          setChests(prev => prev.map(c => c.id === chestHere.id ? { ...c, opened: true } : c));
          
          return {
            ...prev,
            player: { ...updatedPlayer, position: newPos, direction: newDirection },
            grid: updateVisibility(prev.grid, newPos, prev.depth),
            turn: prev.turn + 1,
          };
        }
      }

      // Normal movement
      const updatedPlayer = { ...prev.player, position: newPos, direction: newDirection };
      const updatedGrid = updateVisibility(prev.grid, newPos, prev.depth);
      
      // Check if stepped on stairs or cave entrance - auto descend
      const cellType = prev.grid[newPos.y][newPos.x].type;
      if (cellType === 'stairs' || cellType === 'cave_entrance') {
        const newDepth = prev.depth + 1;
        const isBossLevel = newDepth % 5 === 0 && newDepth > 0;
        
        if (prev.depth === 0) {
          // Entering the cave from surface
          addMessage(`🕳️ You enter the dark cave and descend into the depths...`);
          toast.success('Welcome to the caves!', {
            description: 'Find the stairs to go deeper.',
          });
        } else if (isBossLevel) {
          addMessage(`⚠️ You descend to depth ${newDepth}... A powerful presence awaits!`);
          toast.error(`BOSS LEVEL ${newDepth}!`, {
            description: 'Prepare for a fierce battle!',
            duration: 5000,
          });
        } else {
          addMessage(`You descend to depth ${newDepth}...`);
          toast.success(`Depth ${newDepth} - Danger increases!`);
        }

        // Generate new level
        const { grid: newLevelGrid, stairPos, secretRoom } = generateCave(newDepth);
        const isBossFloor = newDepth % 5 === 0 && newDepth > 0;
        
        // On boss floors, hide the stairs until boss is defeated
        let hiddenStairPos: { x: number; y: number } | undefined = undefined;
        if (isBossFloor) {
          newLevelGrid[stairPos.y][stairPos.x].type = 'floor';
          hiddenStairPos = stairPos;
        }
        
        const newMonsters = generateMonsters(newDepth, newLevelGrid);
        
        // Generate companion for this floor (outside of setState to update companion state)
        const newCompanion = generateRescuableCompanion(newDepth, newLevelGrid, { x: 20, y: 20 });
        if (newCompanion) {
          setRescuableCompanions([newCompanion]);
          addMessage(`🐾 You sense a small creature nearby...`);
        } else {
          setRescuableCompanions([]);
        }
        
        // Generate chest for this floor (very rare)
        const newChest = generateChest(newDepth, newLevelGrid, { x: 20, y: 20 });
        if (newChest) {
          setChests([generateSecretChest(secretRoom.chestPosition, isBossFloor), newChest]);
          addMessage(`✨ Something glimmers in the darkness...`);
        } else {
          setChests([generateSecretChest(secretRoom.chestPosition, isBossFloor)]);
        }
        
        // Restore some mana when descending
        const manaRestore = Math.floor(updatedPlayer.maxMana * 0.3);
        const newPlayer = { 
          ...updatedPlayer, 
          position: { x: 20, y: 20 },
          mana: Math.min(updatedPlayer.mana + manaRestore, updatedPlayer.maxMana),
        };
        if (manaRestore > 0 && updatedPlayer.mana < updatedPlayer.maxMana) {
          addMessage(`✨ Restored ${manaRestore} mana`);
        }
        const newVisibleGrid = updateVisibility(newLevelGrid, newPlayer.position, newDepth);

        return {
          ...prev,
          player: newPlayer,
          monsters: newMonsters,
          grid: newVisibleGrid,
          depth: newDepth,
          turn: prev.turn + 1,
          initialMonsterCount: newMonsters.length,
          floorCleared: false,
          hiddenStairPos,
          secretRoom,
        };
      }
      
      // Move monsters
      const movedMonsters = moveMonsters(prev.monsters, newPos, prev.grid);

      // Check if any monster is adjacent and attacks
      const adjacentMonster = movedMonsters.find(m => {
        const dist = Math.abs(m.position.x - newPos.x) + Math.abs(m.position.y - newPos.y);
        return dist === 1;
      });

      if (adjacentMonster) {
        const attack = performCombat(adjacentMonster, updatedPlayer);
        addMessage(attack.message);
        
        if (updatedPlayer.hp <= 0) {
          addMessage('You have died!');
          toast.error('Game Over!');
          return { ...prev, gameOver: true, player: updatedPlayer };
        }
      }

      return {
        ...prev,
        player: updatedPlayer,
        monsters: movedMonsters,
        grid: updatedGrid,
        turn: prev.turn + 1,
      };
    });
  }, [gameState.gameOver, addMessage, rescuableCompanions, companions, chests]);

  const handleDescend = useCallback(() => {
    const cell = gameState.grid[gameState.player.position.y][gameState.player.position.x];
    if (cell.type !== 'stairs') {
      toast.error('You must be standing on stairs to descend!');
      return;
    }

    const newDepth = gameState.depth + 1;
    const isBossLevel = newDepth % 5 === 0;
    
    if (isBossLevel) {
      addMessage(`⚠️ You descend to depth ${newDepth}... A powerful presence awaits!`);
      toast.error(`BOSS LEVEL ${newDepth}!`, {
        description: 'Prepare for a fierce battle!',
        duration: 5000,
      });
    } else {
      addMessage(`You descend to depth ${newDepth}...`);
      toast.success(`Depth ${newDepth} - Danger increases!`);
    }

    // Generate new level
    const { grid: newGrid, stairPos, secretRoom } = generateCave(newDepth);
    const isBossFloor = newDepth % 5 === 0;
    
    // On boss floors, hide the stairs until boss is defeated
    let hiddenStairPos: { x: number; y: number } | undefined = undefined;
    if (isBossFloor) {
      newGrid[stairPos.y][stairPos.x].type = 'floor';
      hiddenStairPos = stairPos;
    }
    
    const monsters = generateMonsters(newDepth, newGrid);
    const player = { ...gameState.player, position: { x: 20, y: 20 } };
    const visibleGrid = updateVisibility(newGrid, player.position, newDepth);
    const newChest = generateChest(newDepth, newGrid, player.position);
    setChests([generateSecretChest(secretRoom.chestPosition, isBossFloor), ...(newChest ? [newChest] : [])]);
    const newCompanion = generateRescuableCompanion(newDepth, newGrid, player.position);
    setRescuableCompanions(newCompanion ? [newCompanion] : []);

    setGameState({
      ...gameState,
      player,
      monsters,
      grid: visibleGrid,
      depth: newDepth,
      turn: gameState.turn + 1,
      initialMonsterCount: monsters.length,
      floorCleared: false,
      hiddenStairPos,
      secretRoom,
    });
  }, [gameState, addMessage]);

  const handleStatAllocate = (stat: 'attack' | 'defense' | 'maxHp' | 'magic') => {
    setGameState(prev => {
      if (prev.player.statPoints <= 0) return prev;
      
      const newPlayer = { ...prev.player, statPoints: prev.player.statPoints - 1 };
      
      if (stat === 'attack') {
        newPlayer.baseAttack += 1;
        newPlayer.attack += 1;
        addMessage(`Attack increased to ${newPlayer.attack}!`);
      } else if (stat === 'defense') {
        newPlayer.baseDefense += 1;
        newPlayer.defense += 1;
        addMessage(`Defense increased to ${newPlayer.defense}!`);
      } else if (stat === 'maxHp') {
        newPlayer.baseMaxHp += 3;
        newPlayer.maxHp += 3;
        newPlayer.hp += 3; // Also heal by the amount
        addMessage(`Max HP increased to ${newPlayer.maxHp}!`);
      } else if (stat === 'magic') {
        newPlayer.baseMagic += 2;
        newPlayer.maxMana += 5; // Also increase max mana
        newPlayer.mana = Math.min(newPlayer.mana + 5, newPlayer.maxMana); // Restore some mana
        addMessage(`Magic increased to ${newPlayer.baseMagic}! Max Mana: ${newPlayer.maxMana}`);
      }
      
      // Close modal if no more points
      if (newPlayer.statPoints <= 0) {
        setShowStatAllocation(false);
      }
      
      return { ...prev, player: newPlayer };
    });
  };

  const handleEquip = (item: Equipment) => {
    setGameState(prev => {
      const newPlayer = equipItem(prev.player, item);
      addMessage(`Equipped ${item.name}`);
      return { ...prev, player: newPlayer };
    });
  };

  const handleUnequip = (slot: keyof PlayerEquipment) => {
    setGameState(prev => {
      const item = prev.player.equipment[slot];
      if (!item) return prev;
      
      if (prev.player.inventory.items.length >= prev.player.inventory.maxSlots) {
        addMessage('Inventory full! Cannot unequip.');
        toast.error('Inventory full!');
        return prev;
      }
      
      const newPlayer = unequipItem(prev.player, slot);
      addMessage(`Unequipped ${item.name}`);
      return { ...prev, player: newPlayer };
    });
  };

  const handleDiscard = (item: InventoryItem) => {
    setGameState(prev => {
      const result = discardItem(prev.player, item);
      const xpResult = gainXP(result.player, result.xpGained);
      
      addMessage(`Discarded ${item.name} for ${result.xpGained} XP`);
      toast.success(`+${result.xpGained} XP`, {
        description: `${item.name} converted to experience`,
      });
      
      if (xpResult.leveledUp) {
        toast.success(xpResult.message);
        setTimeout(() => setShowStatAllocation(true), 500);
      }
      
      return { ...prev, player: xpResult.player };
    });
  };

  const handleUseConsumable = (consumable: Consumable) => {
    setGameState(prev => {
      const result = useConsumable(prev.player, consumable);
      
      if (result.success) {
        addMessage(`🧪 Used ${consumable.name}: ${result.message}`);
        
        if (result.healedAmount && result.healedAmount > 0) {
          toast.success(`+${result.healedAmount} HP`, {
            description: consumable.name,
          });
        } else if (result.manaRestored && result.manaRestored > 0) {
          toast.success(`+${result.manaRestored} Mana`, {
            description: consumable.name,
          });
        } else {
          toast.info(result.message);
        }
      }
      
      return { ...prev, player: result.player };
    });
  };

  const handleCastSpell = useCallback(() => {
    if (gameState.gameOver || gameState.depth === 0) return;

    // Trigger spell effect animation
    setSpellEffect({ active: true, timestamp: Date.now() });
    setTimeout(() => setSpellEffect({ active: false, timestamp: 0 }), 700);

    setGameState(prev => {
      const result = castSpell(prev.player, prev.monsters);
      addMessage(result.message);

      if (!result.success) {
        toast.error(result.message);
        return prev;
      }

      // Update monsters with damage
      let updatedMonsters = prev.monsters.map(m => {
        const damage = result.damageDealt.find(d => d.monsterId === m.id);
        if (damage) {
          return { ...m, hp: Math.max(0, m.hp - damage.damage) };
        }
        return m;
      });

      // Find killed monsters before filtering
      const killedMonsters = updatedMonsters.filter(m => m.hp <= 0);
      const bossKilled = killedMonsters.some(m => m.isBoss);
      
      // Remove killed monsters
      updatedMonsters = updatedMonsters.filter(m => m.hp > 0);

      let newPlayer = result.player;
      let floorCleared = prev.floorCleared;

      // Handle item drops for killed monsters
      killedMonsters.forEach(monster => {
        const droppedItem = generateItemDrop(prev.depth, monster.isBoss);
        if (droppedItem) {
          const addResult = addItemToInventory(newPlayer, droppedItem);
          if (addResult.success) {
            newPlayer = addResult.player;
            addMessage(`💎 ${monster.name} dropped ${droppedItem.name}!`);
            toast.success(`Item dropped!`, {
              description: `${droppedItem.icon} ${droppedItem.name} added to inventory`,
            });
          } else {
            addMessage(`💎 ${droppedItem.name} dropped but inventory is full!`);
            toast.error('Inventory full!', {
              description: `${droppedItem.name} was lost`,
            });
          }
        }
      });

      // Award XP for kills
      let updatedGrid = prev.grid;
      let hiddenStairPos = prev.hiddenStairPos;
      let secretRoom = prev.secretRoom;
      
      if (result.totalXp > 0) {
        // Check for floor clear bonus
        if (updatedMonsters.length === 0 && !prev.floorCleared) {
          const floorClearBonus = Math.floor(prev.initialMonsterCount * 5 * (1 + prev.depth * 0.2));
          result.totalXp += floorClearBonus;
          floorCleared = true;
          addMessage(`🏆 Floor cleared! Bonus XP: +${floorClearBonus}`);
          toast.success(`Floor ${prev.depth} cleared!`, {
            description: `+${floorClearBonus} bonus XP!`,
          });
          
          // Reveal hidden stairs on boss floors when boss is defeated
          if (prev.hiddenStairPos && bossKilled) {
            updatedGrid = prev.grid.map((row, y) =>
              row.map((cell, x) => {
                if (x === prev.hiddenStairPos!.x && y === prev.hiddenStairPos!.y) {
                  return { ...cell, type: 'stairs' as const };
                }
                return cell;
              })
            );
            hiddenStairPos = undefined;
            addMessage(`🚪 The stairs have been revealed! You may now descend.`);
            toast.success('Boss defeated!', {
              description: 'The path forward has been revealed!',
              duration: 5000,
            });
          }
        }

        const xpResult = gainXP(newPlayer, result.totalXp);
        newPlayer = xpResult.player;
        if (xpResult.leveledUp) {
          toast.success(xpResult.message);
          setTimeout(() => setShowStatAllocation(true), 500);
        }
      }

      if (bossKilled) {
        const locked = lockSecretRoom(updatedGrid, secretRoom);
        updatedGrid = locked.grid;
        secretRoom = locked.room;
        addMessage('🔒 A hidden chamber seals with the boss\'s defeat.');
      }

      // Move monsters after spell
      const movedMonsters = moveMonsters(updatedMonsters, prev.player.position, updatedGrid);

      return {
        ...prev,
        player: newPlayer,
        monsters: movedMonsters,
        grid: updatedGrid,
        turn: prev.turn + 1,
        floorCleared,
        hiddenStairPos,
        secretRoom,
      };
    });
  }, [gameState.gameOver, gameState.depth, addMessage]);

  // Handle death - process meta progression and show death screen
  const handleDeath = useCallback(() => {
    const stats = runStatsRef.current;
    stats.depthReached = gameState.depth;
    
    const { newMeta, acornsEarned, newTip } = processRunEnd(metaProgression, stats);
    setMetaProgression(newMeta);
    setDeathStats({ runStats: stats, acornsEarned, newTip });
    setShowDeathScreen(true);
  }, [gameState.depth, metaProgression]);
  
  // Effect to trigger death screen when game over
  useEffect(() => {
    if (gameState.gameOver && !showDeathScreen) {
      handleDeath();
    }
  }, [gameState.gameOver, showDeathScreen, handleDeath]);

  const handleRestart = (latestMeta: MetaProgression) => {
    // Use the shop's current upgrades, not a potentially older render's state.
    setMetaProgression(latestMeta);
    saveMetaProgression(latestMeta);
    // Reset run stats
    runStatsRef.current = {
      depthReached: 0,
      monstersKilled: 0,
      bossesKilled: 0,
      floorsCleared: 0,
      damageDealt: 0,
      damageTaken: 0,
      itemsCollected: 0,
      turnsPlayed: 0,
      xpEarned: 0,
    };
    
    // Create new player with meta upgrades applied
    const basePlayer = createInitialPlayer();
    const player = applyMetaUpgrades(basePlayer, latestMeta);
    // Start at depth 0 (surface)
    const { grid, secretRoom } = generateCave(0);
    
    setGameState({
      player,
      monsters: [],
      grid,
      depth: 0,
      gameOver: false,
      message: '',
      turn: 0,
      initialMonsterCount: 0,
      floorCleared: true,
      hiddenStairPos: undefined,
      secretRoom,
    });
    setMessages([]);
    setStatsOpen(false);
    setInventoryOpen(false);
    setCompanionsOpen(false);
    setSpellEffect({ active: false, timestamp: 0 });
    pressedKeysRef.current.clear();
    if (moveIntervalRef.current !== null) {
      clearTimeout(moveIntervalRef.current);
      moveIntervalRef.current = null;
    }
    setShowStatAllocation(false);
    setShowDeathScreen(false);
    setDeathStats(null);
    setCompanions([]); // Reset companions for new run
    setRescuableCompanions([]);
    setChests([generateSecretChest(secretRoom.chestPosition)]);
    toast.success('New adventure begins!', {
      description: `Run #${latestMeta.totalRuns + 1}`,
    });
  };
  
  const handleMetaUpdate = (newMeta: MetaProgression) => {
    setMetaProgression(newMeta);
  };

  // Use refs to persist key state and functions across re-renders
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const moveIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleMoveRef = useRef(handleMove);
  const handleDescendRef = useRef(handleDescend);
  const handleCastSpellRef = useRef(handleCastSpell);
  const gameOverRef = useRef(gameState.gameOver);

  // Update refs on each render
  useEffect(() => {
    handleMoveRef.current = handleMove;
    handleDescendRef.current = handleDescend;
    handleCastSpellRef.current = handleCastSpell;
    gameOverRef.current = gameState.gameOver;
  });

  // Keyboard controls with diagonal movement support
  useEffect(() => {
    const processMovement = () => {
      if (gameOverRef.current || pressedKeysRef.current.size === 0) return;

      let dx = 0;
      let dy = 0;

      // Check vertical movement
      if (pressedKeysRef.current.has('ArrowUp') || pressedKeysRef.current.has('w') || pressedKeysRef.current.has('k')) {
        dy = -1;
      } else if (pressedKeysRef.current.has('ArrowDown') || pressedKeysRef.current.has('s') || pressedKeysRef.current.has('j')) {
        dy = 1;
      }

      // Check horizontal movement
      if (pressedKeysRef.current.has('ArrowLeft') || pressedKeysRef.current.has('a') || pressedKeysRef.current.has('h')) {
        dx = -1;
      } else if (pressedKeysRef.current.has('ArrowRight') || pressedKeysRef.current.has('d') || pressedKeysRef.current.has('l')) {
        dx = 1;
      }

      // Execute move if there's any direction
      if (dx !== 0 || dy !== 0) {
        handleMoveRef.current(dx, dy);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOverRef.current) return;

      const key = e.key;
      
      // Movement keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'h', 'j', 'k', 'l'].includes(key)) {
        e.preventDefault();
        
        // Prevent key repeat from creating duplicate entries
        if (pressedKeysRef.current.has(key)) return;
        
        pressedKeysRef.current.add(key);
        
        // Process movement immediately
        processMovement();
        
        // Start continuous movement if not already running
        if (!moveIntervalRef.current) {
          moveIntervalRef.current = setInterval(processMovement, 120);
        }
      } else if (key === '.') {
        e.preventDefault();
        handleMoveRef.current(0, 0); // Wait/skip turn
      } else if (key === ' ') {
        e.preventDefault();
        handleCastSpellRef.current(); // Cast magic spell
      } else if (key === '>') {
        e.preventDefault();
        handleDescendRef.current();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key;
      
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'h', 'j', 'k', 'l'].includes(key)) {
        pressedKeysRef.current.delete(key);
        
        // If no movement keys are pressed, stop the interval
        if (pressedKeysRef.current.size === 0 && moveIntervalRef.current) {
          clearInterval(moveIntervalRef.current);
          moveIntervalRef.current = null;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (moveIntervalRef.current) {
        clearInterval(moveIntervalRef.current);
        moveIntervalRef.current = null;
      }
    };
  }, []); // Empty dependency array - only run once on mount

  const canDescend = gameState.grid[gameState.player.position.y]?.[gameState.player.position.x]?.type === 'stairs';

  return (
    <div className="h-screen w-screen bg-background overflow-hidden">
        <div className="relative w-full h-full">
          {/* Game Grid Container - fills entire screen */}
          <div className="absolute inset-0 flex justify-center items-center overflow-hidden">
            <GameGrid gameState={gameState} spellEffect={spellEffect} rescuableCompanions={rescuableCompanions} chests={chests} />
          </div>
          
          {/* Depth Display - Top Center */}
          <div className="absolute top-1 left-1/2 transform -translate-x-1/2 z-10">
            <div className="bg-card/80 border border-border rounded-sm px-1.5 py-0.5 backdrop-blur-sm">
              <div className="text-center pixel-text text-[10px] text-secondary">
                {gameState.depth === 0 ? '🌳 Surface' : `⛏ Depth ${gameState.depth}`}
              </div>
            </div>
          </div>

          {/* HUD - Top Right */}
          <div className="absolute top-1 right-1 z-10 space-y-0.5">
            {/* Health */}
            <div className="bg-card/80 border border-border rounded-sm px-1.5 py-0.5 backdrop-blur-sm w-[110px]">
              <div className="flex items-center gap-1">
                <span className="text-[8px] pixel-text text-muted-foreground w-5">HP</span>
                <div className="flex-1 h-1.5 bg-muted rounded-sm overflow-hidden border border-border">
                  <div 
                    className="h-full bg-health transition-all glow-health"
                    style={{ width: `${(gameState.player.hp / gameState.player.maxHp) * 100}%` }}
                  />
                </div>
                <span className="text-[8px] pixel-text text-foreground whitespace-nowrap">
                  {gameState.player.hp}/{gameState.player.maxHp}
                </span>
              </div>
            </div>

            {/* Mana */}
            <div className="bg-card/80 border border-border rounded-sm px-1.5 py-0.5 backdrop-blur-sm w-[110px]">
              <div className="flex items-center gap-1">
                <span className="text-[8px] pixel-text text-muted-foreground w-5">MP</span>
                <div className="flex-1 h-1.5 bg-muted rounded-sm overflow-hidden border border-border">
                  <div 
                    className="h-full bg-blue-500 transition-all"
                    style={{ 
                      width: `${(gameState.player.mana / gameState.player.maxMana) * 100}%`,
                      boxShadow: '0 0 6px rgba(59, 130, 246, 0.5)'
                    }}
                  />
                </div>
                <span className="text-[8px] pixel-text text-foreground whitespace-nowrap">
                  {gameState.player.mana}/{gameState.player.maxMana}
                </span>
              </div>
            </div>

            {/* Experience */}
            <div className="bg-card/80 border border-border rounded-sm px-1.5 py-0.5 backdrop-blur-sm w-[110px]">
              <div className="flex items-center gap-1">
                <span className="text-[8px] pixel-text text-muted-foreground w-5">XP</span>
                <div className="flex-1 h-1.5 bg-muted rounded-sm overflow-hidden border border-border">
                  <div 
                    className="h-full bg-experience transition-all"
                    style={{ 
                      width: `${(gameState.player.xp / gameState.player.xpToNextLevel) * 100}%`,
                      boxShadow: '0 0 6px hsl(var(--experience) / 0.3)'
                    }}
                  />
                </div>
                <span className="text-[8px] pixel-text text-foreground whitespace-nowrap">
                  {gameState.player.xp}/{gameState.player.xpToNextLevel}
                </span>
              </div>
            </div>

            {/* Level + Inventory + Companions row */}
            <div className="flex gap-0.5">
              <button
                onClick={() => gameState.player.statPoints > 0 ? setShowStatAllocation(true) : setStatsOpen(true)}
                className={`bg-card/80 border rounded-sm px-1 py-0.5 backdrop-blur-sm transition-colors text-center flex-1 ${
                  gameState.player.statPoints > 0 
                    ? 'border-secondary hover:bg-secondary/10 animate-pulse' 
                    : 'border-border hover:bg-primary/10'
                }`}
              >
                <div className="text-[9px] pixel-text text-primary leading-tight">
                  Lv{gameState.player.level}
                </div>
              </button>

              <button
                onClick={() => setInventoryOpen(true)}
                className={`bg-card/80 border rounded-sm px-1 py-0.5 backdrop-blur-sm transition-colors text-center flex-1 ${
                  gameState.player.inventory.items.length > 0 
                    ? 'border-secondary hover:bg-secondary/10' 
                    : 'border-border hover:bg-muted/50'
                }`}
              >
                <div className="text-[9px] pixel-text text-foreground leading-tight">
                  🎒{gameState.player.inventory.items.length}
                </div>
              </button>

              <button
                onClick={() => setCompanionsOpen(true)}
                className={`bg-card/80 border rounded-sm px-1 py-0.5 backdrop-blur-sm transition-colors text-center flex-1 ${
                  companions.length > 0 
                    ? 'border-primary hover:bg-primary/10' 
                    : 'border-border hover:bg-muted/50'
                }`}
              >
                <div className="text-[9px] pixel-text text-foreground leading-tight">
                  🐾{companions.length}
                </div>
              </button>
            </div>
          </div>

          {/* Minimap and Message Log - Bottom Left */}
          <div className="absolute bottom-1 left-1 z-10 space-y-1">
            <Minimap 
              grid={gameState.grid}
              playerPosition={gameState.player.position}
              monsters={gameState.monsters}
              rescuableCompanions={rescuableCompanions}
              chests={chests}
              depth={gameState.depth}
            />
            <MessageLog messages={messages} />
          </div>

          {/* Player Stats Modal */}
          <PlayerStats 
            player={gameState.player} 
            isOpen={statsOpen}
            onClose={() => setStatsOpen(false)}
          />

          {/* Inventory Panel */}
          <InventoryPanel
            isOpen={inventoryOpen}
            onClose={() => setInventoryOpen(false)}
            inventory={gameState.player.inventory}
            equipment={gameState.player.equipment}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
            onDiscard={handleDiscard}
            onUseConsumable={handleUseConsumable}
          />

          {/* Companion Panel */}
          <CompanionPanel
            companions={companions}
            isOpen={companionsOpen}
            onClose={() => setCompanionsOpen(false)}
          />

          {/* Stat Allocation Modal */}
          {showStatAllocation && (
            <StatAllocation
              player={gameState.player}
              onAllocate={handleStatAllocate}
              onClose={() => setShowStatAllocation(false)}
            />
          )}

          {/* Death Screen with Meta Progression */}
          {showDeathScreen && deathStats && (
            <DeathScreen
              runStats={deathStats.runStats}
              acornsEarned={deathStats.acornsEarned}
              meta={metaProgression}
              newTip={deathStats.newTip}
              onRestart={handleRestart}
              onMetaUpdate={handleMetaUpdate}
            />
          )}
        </div>
    </div>
  );
};
