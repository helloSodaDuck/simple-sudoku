// Pure sudoku engine: generating, solving and checking puzzles.
// A grid is a flat array of 81 numbers (row by row); 0 means empty.

export type Grid = number[];
export type Difficulty = 'easy' | 'medium' | 'hard' | 'elite';
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'elite'];

// How many filled-in cells ("clues") each difficulty aims to leave.
export const TARGET_CLUES: Record<Difficulty, number> = {
  easy: 40,
  medium: 33,
  hard: 28,
  elite: 23,
};

// Random removal often stalls a few clues above very low targets, so sparse levels get
// several attempts and keep the puzzle with the fewest clues.
const ATTEMPTS: Record<Difficulty, number> = { easy: 1, medium: 1, hard: 2, elite: 12 };

export const rowOf = (i: number) => Math.floor(i / 9);
export const colOf = (i: number) => i % 9;
export const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

// PEERS[i] = every other cell that shares a row, column or box with cell i.
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const peers: number[] = [];
  for (let j = 0; j < 81; j++) {
    if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) {
      peers.push(j);
    }
  }
  return peers;
});

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function canPlace(grid: Grid, i: number, n: number): boolean {
  return PEERS[i].every((p) => grid[p] !== n);
}

// Pick the empty cell with the fewest options (makes backtracking much faster).
function bestEmptyCell(grid: Grid): { index: number; options: number[] } | null {
  let best: { index: number; options: number[] } | null = null;
  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0) continue;
    const options: number[] = [];
    for (let n = 1; n <= 9; n++) if (canPlace(grid, i, n)) options.push(n);
    if (!best || options.length < best.options.length) {
      best = { index: i, options };
      if (options.length <= 1) break;
    }
  }
  return best;
}

// Fills the grid in place with a random valid solution. Returns false if impossible.
function fillRandom(grid: Grid): boolean {
  const cell = bestEmptyCell(grid);
  if (!cell) return true;
  for (const n of shuffle(cell.options)) {
    grid[cell.index] = n;
    if (fillRandom(grid)) return true;
  }
  grid[cell.index] = 0;
  return false;
}

// Counts solutions, stopping early once `limit` is reached.
export function countSolutions(grid: Grid, limit = 2): number {
  const g = [...grid];
  let count = 0;
  const search = (): void => {
    if (count >= limit) return;
    const cell = bestEmptyCell(g);
    if (!cell) {
      count++;
      return;
    }
    for (const n of cell.options) {
      g[cell.index] = n;
      search();
      if (count >= limit) break;
    }
    g[cell.index] = 0;
  };
  search();
  return count;
}

export function solve(grid: Grid): Grid | null {
  const g = [...grid];
  const search = (): boolean => {
    const cell = bestEmptyCell(g);
    if (!cell) return true;
    for (const n of cell.options) {
      g[cell.index] = n;
      if (search()) return true;
    }
    g[cell.index] = 0;
    return false;
  };
  return search() ? g : null;
}

export function generateSolution(): Grid {
  const grid: Grid = new Array(81).fill(0);
  fillRandom(grid);
  return grid;
}

// Makes a puzzle with exactly one solution by removing clues from a full grid.
export function generatePuzzle(difficulty: Difficulty): { puzzle: Grid; solution: Grid } {
  const target = TARGET_CLUES[difficulty];
  let best = removeClues(target);
  for (let k = 1; k < ATTEMPTS[difficulty] && clueCount(best.puzzle) > target; k++) {
    const next = removeClues(target);
    if (clueCount(next.puzzle) < clueCount(best.puzzle)) best = next;
  }
  return best;
}

const clueCount = (g: Grid) => g.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);

function removeClues(target: number): { puzzle: Grid; solution: Grid } {
  const solution = generateSolution();
  const puzzle = [...solution];
  let clues = 81;

  for (const i of shuffle([...Array(81).keys()])) {
    if (clues <= target) break;
    const backup = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle, 2) !== 1) {
      puzzle[i] = backup; // removing this clue would allow a second solution
    } else {
      clues--;
    }
  }
  return { puzzle, solution };
}
