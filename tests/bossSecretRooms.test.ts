import { describe, expect, test } from 'bun:test';
import { canMoveTo, generateCave } from '../src/utils/gameLogic';
import { generateChestLoot, generateSecretChest } from '../src/utils/chestLogic';
import { lockSecretRoom, revealSecretRoom } from '../src/utils/secretRoomLogic';
import type { Cell, Position, SecretRoom } from '../src/types/game';

const DIRECTIONS = [[0, 1], [0, -1], [1, 0], [-1, 0]];

const getOutsideApproach = (grid: Cell[][], room: SecretRoom): Position => {
  const approach = DIRECTIONS.map(([dx, dy]) => ({
    x: room.entrance.x + dx,
    y: room.entrance.y + dy,
  })).find(position => {
    const cell = grid[position.y]?.[position.x];
    return cell && !cell.isSecretRoom && canMoveTo(position, grid);
  });

  if (!approach) throw new Error('No outside approach to the secret entrance.');
  return approach;
};

describe('boss-floor secret rooms', () => {
  test('an undiscovered room cannot be opened after the boss locks it', () => {
    const { grid, secretRoom } = generateCave(5);
    const locked = lockSecretRoom(grid, secretRoom);
    const approach = getOutsideApproach(grid, secretRoom);

    expect(locked.room.locked).toBe(true);
    expect(revealSecretRoom(locked.grid, locked.room)).toEqual(locked.grid);
    expect(canMoveTo(secretRoom.entrance, locked.grid, approach)).toBe(false);
  });

  test('a discovered room rejects entry but lets a player inside leave without becoming trapped', () => {
    const { grid, secretRoom } = generateCave(5);
    const revealedGrid = revealSecretRoom(grid, secretRoom);
    const revealedRoom = { ...secretRoom, revealed: true };
    const locked = lockSecretRoom(revealedGrid, revealedRoom);
    const outside = getOutsideApproach(revealedGrid, secretRoom);
    const inside = secretRoom.floorPositions.find(position =>
      Math.abs(position.x - secretRoom.entrance.x) + Math.abs(position.y - secretRoom.entrance.y) === 1
    );

    expect(inside).toBeDefined();
    expect(canMoveTo(secretRoom.entrance, locked.grid, outside)).toBe(false);
    expect(canMoveTo(secretRoom.entrance, locked.grid, inside!)).toBe(true);
    expect(canMoveTo(outside, locked.grid, secretRoom.entrance)).toBe(true);
    expect(canMoveTo(inside!, locked.grid, secretRoom.entrance)).toBe(false);
  });

  test('boss-floor secret chests are always golden or legendary and keep rare-or-better loot', () => {
    for (const depth of [5, 10, 20]) {
      const { secretRoom } = generateCave(depth);
      for (let roll = 0; roll < 100; roll++) {
        const chest = generateSecretChest(secretRoom.chestPosition, true);
        expect(['golden', 'legendary']).toContain(chest.rarity);
        expect(chest.isMimic).toBe(false);
        const loot = generateChestLoot(chest, depth);
        expect(loot).toHaveLength(1);
        expect(['rare', 'epic', 'legendary']).toContain(loot[0].rarity);
      }
    }
  });

  test('ordinary secret chests retain their golden tier', () => {
    for (const depth of [0, 1, 4, 6]) {
      const { secretRoom } = generateCave(depth);
      expect(secretRoom.locked).toBe(false);
      expect(generateSecretChest(secretRoom.chestPosition).rarity).toBe('golden');
    }
  });
});
