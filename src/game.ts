// Game session state and the reducer that changes it.
// No React Native code here, so the rules can be tested on their own.
import type { Difficulty, Grid } from './sudoku';
import { PEERS, generatePuzzle, solve } from './sudoku';

// Notes are stored per cell as a bitmask: bit n set = pencil mark n is shown.
export type Snapshot = { values: Grid; notes: number[] };

export type GameState = {
  id: string;
  difficulty: Difficulty;
  givens: boolean[]; // true = number generated with the puzzle (locked)
  values: Grid; // 0 = empty
  notes: number[];
  past: Snapshot[]; // undo stack
  future: Snapshot[]; // redo stack
  seconds: number;
  hintsUsed: number; // counts every hint pressed; undo does not lower it
  completed: boolean;
  createdAt: number;
  updatedAt: number;
  selected: number | null; // not saved
};

export type Action =
  | { type: 'SELECT'; index: number | null } // null = deselect
  | { type: 'PLACE'; n: number } // marker
  | { type: 'TOGGLE_NOTE'; n: number } // pencil
  | { type: 'HINT'; index: number; n: number } // reveal n in an empty cell, as if the player placed it
  | { type: 'ERASE' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'TICK' };

const HISTORY_LIMIT = 500;

export function createGame(difficulty: Difficulty): GameState {
  const { puzzle } = generatePuzzle(difficulty);
  const now = Date.now();
  return {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    difficulty,
    givens: puzzle.map((v) => v !== 0),
    values: puzzle,
    notes: new Array(81).fill(0),
    past: [],
    future: [],
    seconds: 0,
    hintsUsed: 0,
    completed: false,
    createdAt: now,
    updatedAt: now,
    selected: null,
  };
}

export const hasNote = (mask: number, n: number) => (mask & (1 << n)) !== 0;

// Cells holding a number that also appears in their row, column or box.
export function findConflicts(values: Grid): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < 81; i++) {
    const v = values[i];
    if (v !== 0 && PEERS[i].some((p) => values[p] === v)) out.add(i);
  }
  return out;
}

// Complete = every cell filled and no sudoku rule broken.
export function isComplete(values: Grid): boolean {
  return values.every((v) => v !== 0) && findConflicts(values).size === 0;
}

// Records the current board on the undo stack and forgets any redo steps.
function commit(s: GameState, values: Grid, notes: number[]): GameState {
  const past = [...s.past, { values: s.values, notes: s.notes }].slice(-HISTORY_LIMIT);
  const next = { ...s, values, notes, past, future: [], updatedAt: Date.now() };
  return isComplete(values) ? { ...next, completed: true } : next;
}

function editable(s: GameState): number | null {
  const i = s.selected;
  if (i === null || s.completed || s.givens[i]) return null;
  return i;
}

// Places a full-size digit: clears the cell's own notes, then removes ONLY this digit
// from notes in the same row, column and box. One undoable step.
function placeDigit(s: GameState, i: number, n: number): GameState {
  const values = [...s.values];
  const notes = [...s.notes];
  values[i] = n;
  notes[i] = 0;
  for (const p of PEERS[i]) notes[p] &= ~(1 << n);
  return commit(s, values, notes);
}

// Picks a random empty cell (no full-size digit; notes don't count) and its correct digit.
export function pickHint(s: GameState, random = Math.random): { index: number; n: number } | null {
  const empty = s.values.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return null;
  const solution = solve(s.values.map((v, i) => (s.givens[i] ? v : 0)));
  if (!solution) return null;
  const index = empty[Math.floor(random() * empty.length)];
  return { index, n: solution[index] };
}

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'SELECT':
      // pressing the already-selected cell again deselects it
      return { ...s, selected: a.index === s.selected ? null : a.index };

    case 'TICK':
      return s.completed ? s : { ...s, seconds: s.seconds + 1 };

    case 'PLACE': {
      const i = editable(s);
      if (i === null || s.values[i] === a.n) return s;
      return placeDigit(s, i, a.n);
    }

    case 'HINT': {
      if (s.completed || s.givens[a.index] || s.values[a.index] !== 0) return s;
      // behaves exactly like selecting the cell and placing the digit
      return placeDigit({ ...s, selected: a.index, hintsUsed: (s.hintsUsed ?? 0) + 1 }, a.index, a.n);
    }

    case 'TOGGLE_NOTE': {
      const i = editable(s);
      if (i === null || s.values[i] !== 0) return s;
      const notes = [...s.notes];
      notes[i] ^= 1 << a.n;
      return commit(s, s.values, notes);
    }

    case 'ERASE': {
      const i = editable(s);
      if (i === null || (s.values[i] === 0 && s.notes[i] === 0)) return s;
      const values = [...s.values];
      const notes = [...s.notes];
      values[i] = 0;
      notes[i] = 0;
      return commit(s, values, notes);
    }

    case 'UNDO': {
      const prev = s.past[s.past.length - 1];
      if (!prev || s.completed) return s;
      return {
        ...s,
        values: prev.values,
        notes: prev.notes,
        past: s.past.slice(0, -1),
        future: [...s.future, { values: s.values, notes: s.notes }],
        updatedAt: Date.now(),
      };
    }

    case 'REDO': {
      const next = s.future[s.future.length - 1];
      if (!next || s.completed) return s;
      const restored = {
        ...s,
        values: next.values,
        notes: next.notes,
        past: [...s.past, { values: s.values, notes: s.notes }],
        future: s.future.slice(0, -1),
        updatedAt: Date.now(),
      };
      return isComplete(next.values) ? { ...restored, completed: true } : restored;
    }
  }
}

export const formatTime = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? h + ':' : ''}${mm}:${String(s).padStart(2, '0')}`;
};
