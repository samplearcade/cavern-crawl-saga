import { useState, useEffect, useCallback } from 'react';
import { GameState } from '@/types/game';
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
} from '@/utils/gameLogic';
import { GameGrid } from './GameGrid';
import { GameStats } from './GameStats';
import { GameControls } from './GameControls';
import { MessageLog } from './MessageLog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export const Game = () => {
  const [gameState, setGameState] = useState<GameState>(() => {
    const player = createInitialPlayer();
    const grid = generateCave(1);
    const monsters = generateMonsters(1, grid);
    const visibleGrid = updateVisibility(grid, player.position, 1);
    
    return {
      player,
      monsters,
      grid: visibleGrid,
      depth: 1,
      gameOver: false,
      message: '',
      turn: 0,
    };
  });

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

  const handleMove = useCallback((dx: number, dy: number) => {
    if (gameState.gameOver) return;

    setGameState(prev => {
      const newPos = {
        x: prev.player.position.x + dx,
        y: prev.player.position.y + dy,
      };

      // Check if can move
      if (!canMoveTo(newPos, prev.grid)) {
        return prev;
      }

      // Check for monster at new position
      const monster = getMonsterAt(newPos, prev.monsters);
      if (monster) {
        // Combat!
        const { damage, message } = performCombat(prev.player, monster);
        addMessage(message);

        const updatedMonsters = prev.monsters.map(m =>
          m.id === monster.id ? { ...m, hp: monster.hp } : m
        );

        // Check if monster died
        if (monster.hp <= 0) {
          addMessage(`${monster.name} is defeated!`);
          const { message: xpMsg } = gainXP(prev.player, monster.xpReward);
          addMessage(xpMsg);
          
          return {
            ...prev,
            monsters: updatedMonsters.filter(m => m.id !== monster.id),
            turn: prev.turn + 1,
          };
        }

        // Monster attacks back
        const counterAttack = performCombat(monster, prev.player);
        addMessage(counterAttack.message);

        if (prev.player.hp <= 0) {
          addMessage('You have died!');
          toast.error('Game Over!');
          return { ...prev, gameOver: true };
        }

        // Move monsters
        const movedMonsters = moveMonsters(updatedMonsters, prev.player.position, prev.grid);
        
        return {
          ...prev,
          monsters: movedMonsters,
          turn: prev.turn + 1,
        };
      }

      // Normal movement
      const updatedPlayer = { ...prev.player, position: newPos };
      const updatedGrid = updateVisibility(prev.grid, newPos, prev.depth);
      
      // Check if stepped on stairs - auto descend
      if (prev.grid[newPos.y][newPos.x].type === 'stairs') {
        const newDepth = prev.depth + 1;
        addMessage(`You descend to depth ${newDepth}...`);
        toast.success(`Depth ${newDepth} - Danger increases!`);

        // Generate new level
        const newLevelGrid = generateCave(newDepth);
        const newMonsters = generateMonsters(newDepth, newLevelGrid);
        const newPlayer = { ...updatedPlayer, position: { x: 10, y: 10 } };
        const newVisibleGrid = updateVisibility(newLevelGrid, newPlayer.position, newDepth);

        return {
          ...prev,
          player: newPlayer,
          monsters: newMonsters,
          grid: newVisibleGrid,
          depth: newDepth,
          turn: prev.turn + 1,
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
  }, [gameState.gameOver, addMessage]);

  const handleDescend = useCallback(() => {
    const cell = gameState.grid[gameState.player.position.y][gameState.player.position.x];
    if (cell.type !== 'stairs') {
      toast.error('You must be standing on stairs to descend!');
      return;
    }

    const newDepth = gameState.depth + 1;
    addMessage(`You descend to depth ${newDepth}...`);
    toast.success(`Depth ${newDepth} - Danger increases!`);

    // Generate new level
    const grid = generateCave(newDepth);
    const monsters = generateMonsters(newDepth, grid);
    const player = { ...gameState.player, position: { x: 10, y: 10 } };
    const visibleGrid = updateVisibility(grid, player.position, newDepth);

    setGameState({
      ...gameState,
      player,
      monsters,
      grid: visibleGrid,
      depth: newDepth,
      turn: gameState.turn + 1,
    });
  }, [gameState, addMessage]);

  const handleRestart = () => {
    const player = createInitialPlayer();
    const grid = generateCave(1);
    const monsters = generateMonsters(1, grid);
    const visibleGrid = updateVisibility(grid, player.position, 1);
    
    setGameState({
      player,
      monsters,
      grid: visibleGrid,
      depth: 1,
      gameOver: false,
      message: '',
      turn: 0,
    });
    setMessages([]);
    toast.success('New adventure begins!');
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.gameOver) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'k':
          e.preventDefault();
          handleMove(0, -1);
          break;
        case 'ArrowDown':
        case 's':
        case 'j':
          e.preventDefault();
          handleMove(0, 1);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'h':
          e.preventDefault();
          handleMove(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'l':
          e.preventDefault();
          handleMove(1, 0);
          break;
        case '.':
        case ' ':
          e.preventDefault();
          handleMove(0, 0);
          break;
        case '>':
          e.preventDefault();
          handleDescend();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleMove, handleDescend, gameState.gameOver]);

  const canDescend = gameState.grid[gameState.player.position.y]?.[gameState.player.position.x]?.type === 'stairs';

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-4">
          <h1 className="text-4xl font-bold pixel-text text-primary mb-2 glow-torch">
            CAVE DELVER
          </h1>
          <p className="text-sm text-muted-foreground">
            A Roguelike Adventure into the Depths
          </p>
        </header>

        <div className="relative flex justify-center">
          {/* Game Grid */}
          <GameGrid gameState={gameState} />
          
          {/* Stats Overlay - Top Left */}
          <div className="absolute top-4 left-4 z-10">
            <GameStats
              player={gameState.player}
              depth={gameState.depth}
              turn={gameState.turn}
            />
          </div>

          {/* Controls Overlay - Bottom Right */}
          <div className="absolute bottom-4 right-4 z-10">
            <GameControls
              onMove={handleMove}
              onDescend={handleDescend}
              canDescend={canDescend}
              gameOver={gameState.gameOver}
            />
          </div>

          {/* Message Log Overlay - Bottom Left */}
          <div className="absolute bottom-4 left-4 z-10">
            <MessageLog messages={messages} />
          </div>

          {/* Game Over Overlay - Center */}
          {gameState.gameOver && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
              <div className="bg-destructive/90 border-2 border-destructive rounded-sm p-6 text-center space-y-3 backdrop-blur-sm">
                <div className="text-3xl font-bold pixel-text text-white">
                  GAME OVER
                </div>
                <div className="text-sm text-white/90">
                  You reached depth {gameState.depth} and level {gameState.player.level}
                </div>
                <Button onClick={handleRestart} className="w-full" variant="destructive">
                  Restart Adventure
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
