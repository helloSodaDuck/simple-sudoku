// Light and dark color palettes, plus a provider that remembers the choice.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_PREFS, Prefs, ThemeMode, loadPrefs, loadTheme, savePrefs, saveTheme } from './storage';

export type Colors = {
  background: string;
  surface: string;
  text: string; // never pure black / pure white
  textMuted: string;
  given: string; // numbers generated with the puzzle
  entry: string; // numbers the player placed
  error: string; // conflicting numbers
  note: string;
  lineHighlight: string; // selected row + column
  sameDigit: string; // digits matching the selected cell's digit
  sameDigitBg: string;
  hintFlash: string; // flashes on a cell revealed by a hint
  selected: string; // selected square
  gridThin: string;
  disabled: string; // disabled buttons: muted but still clearly visible
  gridThick: string;
  accent: string;
  accentSoft: string;
  overlay: string;
};

const light: Colors = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  text: '#1F2933',
  textMuted: '#5B6675',
  given: '#1F2933',
  entry: '#2251C4',
  error: '#A31515', // dark red
  note: '#4A5462',
  lineHighlight: '#E3EBF8',
  sameDigit: '#0B2E73', // dark blue
  sameDigitBg: '#C9D9F5',
  hintFlash: '#F6CF5A',
  selected: '#B9CFF3',
  gridThin: '#C5CBD3',
  disabled: '#9AA3AE',
  gridThick: '#3A4350',
  accent: '#2251C4',
  accentSoft: '#DCE6FA',
  overlay: 'rgba(31,41,51,0.45)',
};

const dark: Colors = {
  background: '#202124', // dark grey, not black
  surface: '#2B2D31',
  text: '#ECEDEF',
  textMuted: '#A3A9B1',
  given: '#ECEDEF',
  entry: '#8AB4F8',
  error: '#FF8A80', // light red, readable on dark grey
  note: '#B7BDC5',
  lineHighlight: '#323843',
  sameDigit: '#A8C7FA', // light blue
  sameDigitBg: '#2E3E5C',
  hintFlash: '#8A6A12',
  selected: '#3E5072',
  gridThin: '#454A52',
  disabled: '#6B727B',
  gridThick: '#A3A9B1',
  accent: '#8AB4F8',
  accentSoft: '#33405A',
  overlay: 'rgba(10,10,12,0.6)',
};

type ThemeValue = {
  mode: ThemeMode;
  colors: Colors;
  setMode: (m: ThemeMode) => void;
  prefs: Prefs; // "Show remaining number count", "Display timer in-game"
  setPref: (key: keyof Prefs, value: boolean) => void;
  ready: boolean;
};
const ThemeContext = createContext<ThemeValue>({
  mode: 'light',
  colors: light,
  setMode: () => {},
  prefs: DEFAULT_PREFS,
  setPref: () => {},
  ready: false,
});

// Holds the theme and the other settings; every change applies immediately and is saved.
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(system === 'dark' ? 'dark' : 'light');
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([loadTheme(), loadPrefs()]).then(([savedTheme, savedPrefs]) => {
      if (savedTheme) setModeState(savedTheme);
      setPrefs(savedPrefs);
      setReady(true);
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    saveTheme(m);
  };

  const setPref = (key: keyof Prefs, value: boolean) => {
    setPrefs((p) => {
      const next = { ...p, [key]: value };
      savePrefs(next);
      return next;
    });
  };

  return (
    <ThemeContext.Provider value={{ mode, colors: mode === 'dark' ? dark : light, setMode, prefs, setPref, ready }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
