import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Lato_400Regular, Lato_700Bold, Lato_900Black } from '@expo-google-fonts/lato';
import { ThemeProvider, useTheme } from './src/theme';
import MenuScreen from './src/screens/MenuScreen';
import GameScreen from './src/screens/GameScreen';
import PreviousGamesScreen from './src/screens/PreviousGamesScreen';
import { GameState, createGame } from './src/game';
import type { Difficulty } from './src/sudoku';
import { SavedGame, addNewGame, loadGames, loadResumable } from './src/storage';

type Screen = { name: 'menu' } | { name: 'previous' } | { name: 'game'; game: GameState };

function Root() {
  const { colors, mode, ready } = useTheme();
  const [fontsLoaded, fontError] = useFonts({ Lato_400Regular, Lato_700Bold, Lato_900Black });
  const fontsReady = fontsLoaded || !!fontError; // if fonts fail, fall back to the system font
  const [screen, setScreen] = useState<Screen>({ name: 'menu' });
  const [games, setGames] = useState<SavedGame[]>([]);
  const [resumable, setResumable] = useState<SavedGame | null>(null);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    setGames([...(await loadGames())]);
    setResumable(await loadResumable());
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const open = (g: SavedGame) => setScreen({ name: 'game', game: { ...g, hintsUsed: g.hintsUsed ?? 0, selected: null } }); // older saves have no hint count

  const startNew = async (d: Difficulty) => {
    const game = createGame(d);
    await addNewGame(game); // also removes sessions past the 10 most recent
    setScreen({ name: 'game', game });
  };

  const backToMenu = useCallback(async () => {
    await refresh();
    setScreen({ name: 'menu' });
  }, [refresh]);

  if (!ready || !loaded || !fontsReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    // Everything (menu, game, lists) sits in one centered column, max 500px wide.
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 500 }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {screen.name === 'menu' && (
        <MenuScreen
          resumable={resumable}
          savedCount={games.length}
          onNewGame={startNew}
          onResume={() => resumable && open(resumable)}
          onPrevious={() => setScreen({ name: 'previous' })}
        />
      )}
      {screen.name === 'previous' && (
        <PreviousGamesScreen games={games} onOpen={open} onBack={() => setScreen({ name: 'menu' })} />
      )}
      {screen.name === 'game' && <GameScreen key={screen.game.id} initial={screen.game} onExit={backToMenu} />}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Root />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
