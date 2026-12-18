import { Cell, CellType, Position, SecretRoom } from '@/types/game';

interface SecretRoomOptions {
  wallType: Extract<CellType, 'wall' | 'nest_wall'>;
  floorType: Extract<CellType, 'floor' | 'nest'>;
}

interface SecretLayout {
  approach: Position;
  entrance: Position;
  floorPositions: Position[];
  wallPositions: Position[];
  chestPosition: Position;
}

const DIRECTIONS: Position[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

const keyOf = (position: Position) => `${position.x},${position.y}`;

// Build a sealed 5x5 chamber beyond a single wall tile. The near-side center
// is the secret entrance; all other perimeter tiles remain ordinary walls.
const getSecretLayout = (approach: Position, direction: Position): SecretLayout => {
  const perpendicular = { x: -direction.y, y: direction.x };
  const point = (along: number, across: number): Position => ({
    x: approach.x + direction.x * along + perpendicular.x * across,
    y: approach.y + direction.y * along + perpendicular.y * across,
  });

  const entrance = point(1, 0);
  const floorPositions: Position[] = [];
  const wallPositions: Position[] = [];

  for (let along = 1; along <= 5; along++) {
    for (let across = -2; across <= 2; across++) {
      const position = point(along, across);
      const isFloor = along >= 2 && along <= 4 && across >= -1 && across <= 1;
      const isEntrance = position.x === entrance.x && position.y === entrance.y;

      if (isFloor) floorPositions.push(position);
      else if (!isEntrance) wallPositions.push(position);
    }
  }

  return {
    approach,
    entrance,
    floorPositions,
    wallPositions,
    chestPosition: point(3, 0),
  };
};

const isInsideGrid = (grid: Cell[][], position: Position) =>
  position.y >= 1 && position.y < grid.length - 1 &&
  position.x >= 1 && position.x < grid[position.y].length - 1;

const layoutIsInsideGrid = (grid: Cell[][], layout: SecretLayout) =>
  [layout.entrance, ...layout.floorPositions, ...layout.wallPositions]
    .every(position => isInsideGrid(grid, position));

const writeSecretRoom = (
  grid: Cell[][],
  layout: SecretLayout,
  options: SecretRoomOptions,
): SecretRoom => {
  for (const position of [...layout.floorPositions, ...layout.wallPositions]) {
    const cell = grid[position.y][position.x];
    cell.type = options.wallType;
    cell.explored = false;
    cell.visible = false;
    cell.isSecretRoom = true;
    cell.secretRevealed = false;
    cell.secretLocked = false;
    cell.isSecretWall = false;
  }

  // Until discovery, this cell renders and appears on the minimap exactly like
  // every other wall of the same type.
  const entranceCell = grid[layout.entrance.y][layout.entrance.x];
  entranceCell.type = options.wallType;
  entranceCell.isSecretWall = true;
  entranceCell.isSecretRoom = false;
  entranceCell.secretRevealed = false;
  entranceCell.secretLocked = false;

  return {
    entrance: layout.entrance,
    floorPositions: layout.floorPositions,
    wallPositions: layout.wallPositions,
    chestPosition: layout.chestPosition,
    revealed: false,
    locked: false,
    wallType: options.wallType,
    floorType: options.floorType,
  };
};

export const placeSecretRoom = (
  grid: Cell[][],
  reachableTiles: Position[],
  options: SecretRoomOptions,
): SecretRoom => {
  const candidates = (reachableTiles.length > 0 ? reachableTiles : [{ x: 20, y: 20 }])
    .flatMap(approach => DIRECTIONS.map(direction => getSecretLayout(approach, direction)))
    .filter(layout => layoutIsInsideGrid(grid, layout) &&
      [layout.entrance, ...layout.floorPositions, ...layout.wallPositions]
        .every(position => Math.max(Math.abs(position.x - 20), Math.abs(position.y - 20)) >= 5));

  // Prefer a chamber carved entirely from existing walls so no normal floor or
  // corridor is removed. Random selection makes its position different each run.
  const seamlessCandidates = candidates.filter(layout =>
    [layout.entrance, ...layout.floorPositions, ...layout.wallPositions]
      .every(position => grid[position.y][position.x].type === options.wallType)
  );

  let selected: SecretLayout | undefined;
  if (seamlessCandidates.length > 0) {
    selected = seamlessCandidates[Math.floor(Math.random() * seamlessCandidates.length)];
  } else {
    // Extremely open maps still get exactly one room. Pick the candidate that
    // replaces the fewest ordinary floors, then rebuild reachability afterward.
    const fewestFloors = Math.min(...candidates.map(layout =>
      [layout.entrance, ...layout.floorPositions, ...layout.wallPositions]
        .filter(position => grid[position.y][position.x].type !== options.wallType).length
    ));
    const fallbacks = candidates.filter(layout =>
      [layout.entrance, ...layout.floorPositions, ...layout.wallPositions]
        .filter(position => grid[position.y][position.x].type !== options.wallType).length === fewestFloors
    );
    selected = fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }

  if (!selected) {
    throw new Error('Unable to place the guaranteed secret room.');
  }

  const room = writeSecretRoom(grid, selected, options);

  // A rare fallback can replace part of a corridor. Reconnect its approach
  // without cutting through the chamber or adding another opening.
  const findPath = (allowWalls: boolean): Position[] | undefined => {
    const start = { x: 20, y: 20 };
    const queue = [start];
    const previous = new Map<string, Position | undefined>([[keyOf(start), undefined]]);
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];
      if (keyOf(current) === keyOf(selected.approach)) {
        const path: Position[] = [];
        let step: Position | undefined = current;
        while (step) {
          path.push(step);
          step = previous.get(keyOf(step));
        }
        return path;
      }
      for (const direction of DIRECTIONS) {
        const next = { x: current.x + direction.x, y: current.y + direction.y };
        const cell = grid[next.y]?.[next.x];
        if (!isInsideGrid(grid, next) || !cell || cell.isSecretRoom || cell.isSecretWall ||
            previous.has(keyOf(next)) || (!allowWalls && cell.type !== options.floorType)) continue;
        previous.set(keyOf(next), current);
        queue.push(next);
      }
    }
    return undefined;
  };
  if (!findPath(false)) {
    const path = findPath(true);
    if (!path) throw new Error('Secret room approach is unreachable.');
    for (const position of path) grid[position.y][position.x].type = options.floorType;
  }
  return room;
};

// The surface room is concealed behind the south side of the squirrel's nest.
// Its single secret block is part of the existing woven rim, not another tree.
export const placeSurfaceSecretRoom = (grid: Cell[][]): SecretRoom => {
  const layout = getSecretLayout({ x: 20, y: 31 }, { x: 0, y: 1 });
  return writeSecretRoom(grid, layout, { wallType: 'nest_wall', floorType: 'nest' });
};

export const revealSecretRoom = (grid: Cell[][], room: SecretRoom): Cell[][] => {
  if (room.locked) return grid;

  const floorKeys = new Set([...room.floorPositions, room.entrance].map(keyOf));
  const wallKeys = new Set(room.wallPositions.map(keyOf));

  return grid.map((row, y) => row.map((cell, x) => {
    const key = `${x},${y}`;
    if (floorKeys.has(key)) {
      return {
        ...cell,
        type: room.floorType,
        isSecretWall: false,
        isSecretRoom: true,
        secretRevealed: true,
      };
    }
    if (wallKeys.has(key)) {
      return {
        ...cell,
        type: room.wallType,
        isSecretRoom: true,
        secretRevealed: true,
      };
    }
    return cell;
  }));
};

// Boss death seals only the entrance. A player already inside may still cross
// it to leave, but cannot go back into the chamber from that entrance tile.
export const lockSecretRoom = (
  grid: Cell[][],
  room: SecretRoom,
): { grid: Cell[][]; room: SecretRoom } => {
  if (room.locked) return { grid, room };

  const lockedGrid = grid.map((row, y) => row.map((cell, x) => {
    if (x !== room.entrance.x || y !== room.entrance.y) return cell;
    return {
      ...cell,
      isSecretWall: true,
      secretLocked: true,
    };
  }));

  return { grid: lockedGrid, room: { ...room, locked: true } };
};

// The minimap uses this for tiles and every entity, even after discovery.
export const isSecretRoomPosition = (grid: Cell[][], position: Position): boolean =>
  Boolean(grid[position.y]?.[position.x]?.isSecretRoom);

// Replace secret geometry with ordinary terrain on the minimap. A terrain mask
// avoids revealing a suspicious room-shaped blank area, even on the surface.
export const getMinimapCell = (cell: Cell, depth: number): Cell => {
  if (!cell.isSecretRoom) return cell;
  return {
    ...cell,
    type: depth === 0 ? 'grass' : 'wall',
    explored: depth === 0 ? true : cell.explored,
  };
};
