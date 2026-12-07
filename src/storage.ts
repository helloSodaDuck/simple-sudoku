// Saves settings and game sessions on the device so they survive app restarts.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Difficulty } from './sudoku';
import type { GameState } from './game';

export const MAX_SAVED_GAMES = 10;

const KEYS = {
  theme: 'sudoku.theme',
  prefs: 'sudoku.prefs',
  games: 'sudoku.games',
  lastPlayed: 'sudoku.lastPlayed',
  records: 'sudoku.records',
};

export type ThemeMode = 'light' | 'dark';
export type SavedGame = Omit<GameState, 'selected'>;
export type CompletedRecord = { difficulty: Difficulty; seconds: number; hintsUsed: number; finishedAt: number };

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
const writeJSON = (key: string, value: unknown) =>
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

// ---- theme ----
export const loadTheme = () => readJSON<ThemeMode | null>(KEYS.theme, null);
export const saveTheme = (mode: ThemeMode) => writeJSON(KEYS.theme, mode);

// ---- other settings (hint button off by default, the rest on) ----
export type Prefs = { showRemaining: boolean; showTimer: boolean; keepPencil: boolean; showHint: boolean };
export const DEFAULT_PREFS: Prefs = { showRemaining: true, showTimer: true, keepPencil: true, showHint: false };
export const loadPrefs = async (): Promise<Prefs> => ({
  ...DEFAULT_PREFS,
  ...(await readJSON<Partial<Prefs>>(KEYS.prefs, {})),
});
export const savePrefs = (p: Prefs) => writeJSON(KEYS.prefs, p);

// ---- games (only unfinished games are kept, newest first) ----
let cache: SavedGame[] | null = null;

export async function loadGames(): Promise<SavedGame[]> {
  if (!cache) cache = await readJSON<SavedGame[]>(KEYS.games, []);
  return cache;
}

function strip(game: GameState): SavedGame {
  const { selected: _selected, ...rest } = game;
  return rest;
}

// Called when a new session begins: adds it and drops anything past 10 games.
export async function addNewGame(game: GameState) {
  const games = await loadGames();
  cache = [strip(game), ...games.filter((g) => g.id !== game.id)].slice(0, MAX_SAVED_GAMES);
  await writeJSON(KEYS.games, cache);
  await writeJSON(KEYS.lastPlayed, game.id);
}

export async function saveGame(game: GameState) {
  const games = await loadGames();
  if (!games.some((g) => g.id === game.id)) return; // deleted (completed) game
  cache = games.map((g) => (g.id === game.id ? strip(game) : g));
  await writeJSON(KEYS.games, cache);
}

export async function markPlayed(id: string) {
  await writeJSON(KEYS.lastPlayed, id);
}

// A completed game is removed for good and can never be reopened.
export async function completeGame(game: GameState) {
  const games = await loadGames();
  cache = games.filter((g) => g.id !== game.id);
  await writeJSON(KEYS.games, cache);
  await AsyncStorage.removeItem(KEYS.lastPlayed).catch(() => {});
  const records = await readJSON<CompletedRecord[]>(KEYS.records, []);
  records.unshift({
    difficulty: game.difficulty,
    seconds: game.seconds,
    hintsUsed: game.hintsUsed ?? 0,
    finishedAt: Date.now(),
  });
  await writeJSON(KEYS.records, records.slice(0, 200));
}

// The game the Resume button opens: the most recently played, if unfinished.
export async function loadResumable(): Promise<SavedGame | null> {
  const id = await readJSON<string | null>(KEYS.lastPlayed, null);
  if (!id) return null;
  const games = await loadGames();
  return games.find((g) => g.id === id) ?? null;
}

export const loadRecords = () => readJSON<CompletedRecord[]>(KEYS.records, []);
