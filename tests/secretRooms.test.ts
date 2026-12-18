import { describe, expect, test } from 'bun:test';
import { generateCave, canMoveTo, updateVisibility } from '../src/utils/gameLogic';
import { generateChestLoot, generateSecretChest } from '../src/utils/chestLogic';
import { getMinimapCell, isSecretRoomPosition, lockSecretRoom, revealSecretRoom } from '../src/utils/secretRoomLogic';
import type { Cell, Position } from '../src/types/game';

const key = (position: Position) => `${position.x},${position.y}`;
const reachable = (grid: Cell[][], start: Position): Set<string> => {
  const queue = [start];
  const visited = new Set([key(start)]);
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const next = { x: current.x + dx, y: current.y + dy };
      if (!visited.has(key(next)) && canMoveTo(next, grid)) {
        visited.add(key(next));
        queue.push(next);
      }
    }
  }
  return visited;
};

describe('secret rooms', () => {
  test('every underground floor, including boss floors, has exactly one reachable secret block', () => {
    for (let depth = 1; depth <= 25; depth++) {
      for (let run = 0; run < 4; run++) {
        const { grid, stairPos, secretRoom } = generateCave(depth);
        expect(grid.flat().filter(cell => cell.isSecretWall).length).toBe(1);
        expect(secretRoom.floorPositions.length).toBe(9);
        expect(secretRoom.revealed).toBe(false);
        const visited = reachable(grid, { x: 20, y: 20 });
        expect(visited.has(key(stairPos))).toBe(true);
        expect([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) =>
          visited.has(key({ x: secretRoom.entrance.x + dx, y: secretRoom.entrance.y + dy }))
        )).toBe(true);
        expect(visited.has(key(secretRoom.chestPosition))).toBe(false);
      }
    }
  });

  test('the surface also has one secret block while the normal cave entrance remains reachable', () => {
    const { grid, secretRoom } = generateCave(0);
    expect(grid.flat().filter(cell => cell.isSecretWall).length).toBe(1);
    expect(grid[secretRoom.entrance.y][secretRoom.entrance.x].type).toBe('nest_wall');
    const visited = reachable(grid, { x: 20, y: 20 });
    expect(visited.has('20,18')).toBe(true);
    expect(visited.has('20,31')).toBe(true);
    expect(visited.has(key(secretRoom.chestPosition))).toBe(false);
  });

  test('the secret block has the same terrain type as a normal wall and visibility does not open it', () => {
    const { grid, secretRoom } = generateCave(1);
    const visible = updateVisibility(grid, secretRoom.entrance, 1);
    const block = visible[secretRoom.entrance.y][secretRoom.entrance.x];
    expect(block.type).toBe('wall');
    expect(block.isSecretWall).toBe(true);
    expect(canMoveTo(secretRoom.entrance, visible)).toBe(false);
    expect(canMoveTo(secretRoom.chestPosition, visible)).toBe(false);
    expect(secretRoom.revealed).toBe(false);
  });

  test('revealing the exact entrance opens a path to the chest and back out, not the other walls', () => {
    for (const depth of [0, 1, 5]) {
      const { grid, secretRoom } = generateCave(depth);
      const revealed = revealSecretRoom(grid, secretRoom);
      expect(canMoveTo(secretRoom.entrance, revealed)).toBe(true);
      expect(reachable(revealed, secretRoom.entrance).has(key(secretRoom.chestPosition))).toBe(true);
      expect(reachable(revealed, secretRoom.chestPosition).has('20,20')).toBe(true);
      expect(secretRoom.wallPositions.every(position => !canMoveTo(position, revealed))).toBe(true);
      expect(canMoveTo(secretRoom.chestPosition, grid)).toBe(false);
    }
  });

  test('secret geometry stays masked as ordinary terrain on the minimap after discovery', () => {
    for (const depth of [0, 1, 5]) {
      const { grid, secretRoom } = generateCave(depth);
      const revealed = revealSecretRoom(grid, secretRoom);
      const before = getMinimapCell(grid[secretRoom.chestPosition.y][secretRoom.chestPosition.x], depth);
      const after = getMinimapCell(revealed[secretRoom.chestPosition.y][secretRoom.chestPosition.x], depth);
      expect(after.type).toBe(depth === 0 ? 'grass' : 'wall');
      expect(after.type).toBe(before.type);
      expect(isSecretRoomPosition(revealed, secretRoom.chestPosition)).toBe(true);
      expect(isSecretRoomPosition(revealed, secretRoom.entrance)).toBe(true);
      expect(isSecretRoomPosition(revealed, { x: 20, y: 20 })).toBe(false);
    }
  });

  test('each secret room has a real chest that awards only rare, epic, or legendary equipment', () => {
    for (const depth of [0, 1, 5, 10, 20, 40]) {
      const { secretRoom } = generateCave(depth);
      const chest = generateSecretChest(secretRoom.chestPosition);
      expect(chest.position).toEqual(secretRoom.chestPosition);
      expect(chest.isMimic).toBe(false);
      expect(chest.isSecret).toBe(true);
      for (let roll = 0; roll < 100; roll++) {
        const loot = generateChestLoot(chest, depth);
        expect(loot.length).toBe(1);
        expect(loot[0].type).toBe('equipment');
        expect(['rare', 'epic', 'legendary']).toContain(loot[0].rarity);
      }
    }
  });
});