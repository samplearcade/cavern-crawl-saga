import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createInitialPlayer } from '../src/utils/gameLogic';
import { applyMetaUpgrades, loadMetaProgression, purchaseUpgrade } from '../src/utils/metaProgression';
import { DEFAULT_META_PROGRESSION } from '../src/types/metaProgression';

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

beforeEach(() => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
});

afterEach(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
  else Reflect.deleteProperty(globalThis, 'localStorage');
});

test('a new run retains the stat upgrades just purchased, including after reloading', () => {
  let meta = { ...DEFAULT_META_PROGRESSION, soulAcorns: 100, upgrades: {} };
  for (const id of ['heartier_acorns', 'sharper_claws', 'thicker_fur', 'mystic_tail']) {
    const purchased = purchaseUpgrade(meta, id);
    expect(purchased).not.toBeNull();
    if (!purchased) throw new Error(`Failed to purchase ${id}`);
    meta = purchased;
  }
  expect(meta.soulAcorns).toBe(40);
  expect(loadMetaProgression().upgrades).toEqual(meta.upgrades);
  for (const progression of [meta, loadMetaProgression()]) {
    const player = applyMetaUpgrades(createInitialPlayer(), progression);
    expect(player.hp).toBe(33);
    expect(player.maxHp).toBe(33);
    expect(player.attack).toBe(6);
    expect(player.defense).toBe(3);
    expect(player.baseMagic).toBe(10);
    expect(player.mana).toBe(25);
    expect(player.maxMana).toBe(25);
    expect(player.level).toBe(1);
    expect(player.xp).toBe(0);
  }
});