import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Animated, AppState, BackHandler, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Text from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Board from '../components/Board';
import NumberPanel, { PanelKind } from '../components/NumberPanel';
import ToolButton from '../components/ToolButton';
import { ConfirmEraseModal, SettingsModal, SuccessModal } from '../components/Modals';
import { GameState, findConflicts, formatTime, hasNote, pickHint, reducer } from '../game';
import { completeGame, markPlayed, saveGame } from '../storage';
import { useTheme } from '../theme';

type Props = { initial: GameState; onExit: () => void };

export default function GameScreen({ initial, onExit }: Props) {
  const { colors, prefs } = useTheme();
  const { width, height } = useWindowDimensions();
  const [game, dispatch] = useReducer(reducer, initial);
  const [panel, setPanel] = useState<PanelKind | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appActive, setAppActive] = useState(true);
  const [finished, setFinished] = useState(false);

  // Time of the last pencil-note action. Selecting a new cell within 4s of it opens Pencil
  // instead of Marker. A timestamp works as the "hidden timer"; setting it to 0 cancels it.
  const lastNoteAt = useRef(0);
  const PENCIL_STICKY_MS = 4000;
  const cancelPencilTimer = () => {
    lastNoteAt.current = 0;
  };

  const latest = useRef(game);
  latest.current = game;

  const conflicts = useMemo(() => findConflicts(game.values), [game.values]);

  // Same-digit highlight. Selecting a cell with a full-size digit (or placing one) sets it.
  // Selecting empty / notes-only cells keeps the previous highlight. Deselecting clears it.
  const [stickyDigit, setStickyDigit] = useState(0);
  const selectedValue = game.selected !== null ? game.values[game.selected] : 0;
  useEffect(() => {
    if (game.selected === null) setStickyDigit(0);
    else if (selectedValue !== 0) setStickyDigit(selectedValue);
  }, [game.selected, selectedValue]);
  const highlightDigit = game.selected === null ? 0 : selectedValue || stickyDigit;
  // How many of each digit 1–9 are still missing from the grid (9 minus how many are placed).
  // Notes don't count. Shown as superscripts on the marker row only.
  const remaining = useMemo(() => {
    const r = new Array(10).fill(9);
    for (const v of game.values) if (v) r[v]--;
    return r.map((x) => Math.max(0, x));
  }, [game.values]);
  const sel = game.selected;
  const isGiven = sel !== null && game.givens[sel];
  const cellValue = sel !== null ? game.values[sel] : 0;
  const cellNotes = sel !== null ? game.notes[sel] : 0;

  useEffect(() => {
    markPlayed(initial.id);
  }, [initial.id]);

  // ---- timer: runs only while this screen is open, the app is in front, and the game is unfinished ----
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      const active = st === 'active';
      setAppActive(active);
      if (!active) saveGame(latest.current);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!appActive || game.completed) return;
    const t = setInterval(() => dispatch({ type: 'TICK' }), 1000);
    return () => clearInterval(t);
  }, [appActive, game.completed]);

  // ---- save: right after every move, and every 5 seconds for the timer ----
  useEffect(() => {
    if (!game.completed) saveGame(game);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.values, game.notes, game.past.length, game.future.length]);
  useEffect(() => {
    if (game.seconds % 5 === 0 && !game.completed) saveGame(latest.current);
  }, [game.seconds, game.completed]);

  // ---- completion: stop the clock, record it, delete the session for good ----
  useEffect(() => {
    if (game.completed && !finished) {
      setFinished(true);
      setPanel(null);
      completeGame(game);
    }
  }, [game, finished]);

  // ---- back: pause (timer stops when screen closes) and save ----
  const goBack = useCallback(() => {
    if (!latest.current.completed) saveGame(latest.current);
    onExit();
  }, [onExit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [goBack]);

  // ---- interactions ----
  const select = (i: number) => {
    if (sel === i) {
      // tapping the selected cell again = deselect: clears highlights and closes the number row
      dispatch({ type: 'SELECT', index: null });
      setPanel(null);
      return;
    }
    dispatch({ type: 'SELECT', index: i });
    // selecting any cell that already holds a full-size digit (given or placed) cancels the timer
    if (game.values[i] !== 0) cancelPencilTimer();
    if (game.givens[i]) {
      setPanel(null);
      return;
    }
    // Default is Marker, unless a note was made in the last 4 seconds
    // (only when "Keep pencil selected for short duration" is on).
    const recentNote = prefs.keepPencil && Date.now() - lastNoteAt.current < PENCIL_STICKY_MS;
    setPanel(recentNote ? 'pencil' : 'marker');
  };

  // ---- hint: reveal a random empty cell's digit as if the player placed it, then flash it ----
  const [flashIndex, setFlashIndex] = useState<number | null>(null);
  const flashTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => flashTimers.current.forEach(clearTimeout), []);

  const revealHint = () => {
    const hint = pickHint(game);
    if (!hint) return;
    dispatch({ type: 'HINT', index: hint.index, n: hint.n });
    // same side effects as selecting a cell that holds a digit
    cancelPencilTimer();
    setPanel('marker');
    // flash 3 times, half a second apart (on 250ms, off 250ms)
    flashTimers.current.forEach(clearTimeout);
    flashTimers.current = [0, 1, 2].flatMap((k) => [
      setTimeout(() => setFlashIndex(hint.index), k * 500),
      setTimeout(() => setFlashIndex(null), k * 500 + 250),
    ]);
  };

  // ---- helper message: a small bubble shown when a disabled button is tapped ----
  const [helper, setHelper] = useState<string | null>(null);
  const helperOpacity = useRef(new Animated.Value(0)).current;
  const helperTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (helperTimer.current) clearTimeout(helperTimer.current);
  }, []);
  const showHelper = (message: string) => {
    setHelper(message);
    helperOpacity.stopAnimation();
    Animated.timing(helperOpacity, { toValue: 1, duration: 120, useNativeDriver: true }).start();
    if (helperTimer.current) clearTimeout(helperTimer.current);
    helperTimer.current = setTimeout(() => {
      Animated.timing(helperOpacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setHelper(null));
    }, 1800);
  };

  const togglePanel = (kind: PanelKind) => {
    // The 4-second pencil timer ends right away when the player closes the pencil row with
    // the Pencil button, or taps the Marker button while the timer is running.
    if ((kind === 'pencil' && panel === 'pencil') || kind === 'marker') cancelPencilTimer();
    setPanel((p) => (p === kind ? null : kind));
  };

  const pickNumber = (n: number) => {
    if (panel === 'pencil') {
      dispatch({ type: 'TOGGLE_NOTE', n }); // panel stays open
      lastNoteAt.current = Date.now();
    } else {
      dispatch({ type: 'PLACE', n }); // row stays open; another pick replaces the digit
    }
  };

  // The whole app lives in a column at most 500px wide (see App.tsx). The grid fills that
  // column minus a small margin, and shrinks on short screens so the buttons still fit.
  const columnWidth = Math.min(width, 500);
  const boardSize = Math.max(240, Math.min(columnWidth - 16, height - 300) - 4);
  const canEdit = sel !== null && !isGiven;
  const toolWidth = prefs.showHint ? 76 : 84; // 4 buttons must fit on narrow phones
  const hasContent = cellValue !== 0 || cellNotes !== 0;
  // Why marker / pencil / erase are disabled right now (null = a reason specific to each button)
  const lockReason = sel === null ? 'Select a game square' : isGiven ? 'Cannot edit game-generated square' : null;
  const pencilBlocked = lockReason ?? (cellValue !== 0 ? 'This square already has a number' : null);
  const eraseBlocked = lockReason ?? (!hasContent ? 'Nothing to erase in this square' : null);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* top bar: back, timer, settings (difficulty is shown in the in-game settings) */}
      <View style={styles.topBar}>
        <Pressable onPress={goBack} hitSlop={10} accessibilityLabel="Back to menu">
          <MaterialCommunityIcons name="arrow-left" size={26} color={colors.text} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          {/* the clock always runs; this only controls whether it's shown */}
          {prefs.showTimer && (
            <Text style={[styles.timer, { color: colors.text }]}>{formatTime(game.seconds)}</Text>
          )}
        </View>
        <Pressable onPress={() => setSettingsOpen(true)} hitSlop={10} accessibilityLabel="Settings">
          <MaterialCommunityIcons name="cog-outline" size={26} color={colors.text} />
        </Pressable>
      </View>

      {/* grid + tools, centered horizontally and vertically in the remaining space */}
      <View style={styles.center}>
        <View style={{ width: boardSize + 4 }}>
          {/* undo / redo, directly above the grid. Redo only appears when there is something to redo. */}
          <View style={styles.historyRow}>
            {/* Undo is always shown; when there's nothing to undo it looks disabled */}
            <Pressable
              onPress={() => (game.past.length ? dispatch({ type: 'UNDO' }) : showHelper('Nothing to undo yet'))}
              style={styles.historyBtn}
              accessibilityLabel="Undo"
              accessibilityState={{ disabled: game.past.length === 0 }}
            >
              <MaterialCommunityIcons name="undo" size={24} color={game.past.length ? colors.text : colors.disabled} />
              <Text style={{ color: game.past.length ? colors.text : colors.disabled }}>Undo</Text>
            </Pressable>
            {/* Redo's slot is always reserved (just invisible when unavailable) so Undo never moves */}
            <Pressable
              onPress={() => dispatch({ type: 'REDO' })}
              disabled={game.future.length === 0}
              style={[styles.historyBtn, { opacity: game.future.length > 0 ? 1 : 0 }]}
              accessibilityElementsHidden={game.future.length === 0}
              importantForAccessibility={game.future.length > 0 ? 'auto' : 'no-hide-descendants'}
              accessibilityLabel="Redo"
            >
              <Text style={{ color: colors.text }}>Redo</Text>
              <MaterialCommunityIcons name="redo" size={24} color={colors.text} />
            </Pressable>
          </View>

          <Board
            values={game.values}
            notes={game.notes}
            givens={game.givens}
            conflicts={conflicts}
            selected={sel}
            highlightDigit={highlightDigit}
            flashIndex={flashIndex}
            size={boardSize}
            onSelect={select}
          />

          {/* marker / pencil / erase (+ hint on the right when enabled), just under the grid.
              All buttons are always shown. Disabled ones explain why when tapped.
              The group is centered, so turning Hint on shifts the other three a little left. */}
          <View style={[styles.tools, { gap: prefs.showHint ? 8 : 20 }]}>
            {helper && (
              <Animated.View
                pointerEvents="none"
                style={[styles.helperWrap, { opacity: helperOpacity }]}
                accessibilityLiveRegion="polite"
              >
                <View style={[styles.helper, { backgroundColor: colors.text }]}>
                  <Text style={[styles.helperText, { color: colors.surface }]}>{helper}</Text>
                </View>
              </Animated.View>
            )}
            <ToolButton
              icon="marker"
              label="Marker"
              width={toolWidth}
              onPress={() => togglePanel('marker')}
              disabled={lockReason !== null}
              onDisabledPress={() => lockReason && showHelper(lockReason)}
              emphasized={panel === 'marker'}
            />
            <ToolButton
              icon="pencil"
              label="Pencil"
              width={toolWidth}
              onPress={() => togglePanel('pencil')}
              disabled={pencilBlocked !== null}
              onDisabledPress={() => pencilBlocked && showHelper(pencilBlocked)}
              emphasized={panel === 'pencil'}
            />
            <ToolButton
              icon="eraser"
              label="Erase"
              width={toolWidth}
              onPress={() => setConfirmErase(true)}
              disabled={eraseBlocked !== null}
              onDisabledPress={() => eraseBlocked && showHelper(eraseBlocked)}
            />
            {prefs.showHint && (
              <ToolButton
                icon="lightbulb-on-outline"
                label="Hint"
                width={toolWidth}
                onPress={revealHint}
                disabled={game.completed || !game.values.includes(0)}
                onDisabledPress={() => showHelper('No empty squares left')}
              />
            )}
          </View>

          {/* number row 1–9; space is reserved so the grid never jumps when it opens */}
          <View style={styles.numberArea}>
            {panel && canEdit && (
              <NumberPanel
                kind={panel}
                // pencil shows the cell's current notes; marker shows every number unselected
                active={(n) => panel === 'pencil' && hasNote(cellNotes, n)}
                remaining={panel === 'marker' && prefs.showRemaining ? remaining : undefined}
                onPick={pickNumber}
              />
            )}
          </View>
        </View>
      </View>

      <ConfirmEraseModal
        visible={confirmErase}
        onNo={() => setConfirmErase(false)}
        onYes={() => {
          dispatch({ type: 'ERASE' });
          setConfirmErase(false);
        }}
      />
      <SettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} current={{ seconds: game.seconds, difficulty: game.difficulty, hintsUsed: game.hintsUsed ?? 0 }} />
      <SuccessModal visible={finished} seconds={game.seconds} difficulty={game.difficulty} onComplete={onExit} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  timer: { fontSize: 16, fontVariant: ['tabular-nums'], fontWeight: '500' },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'center', // Undo and Redo side by side, centered over the grid
    gap: 24,
    alignItems: 'flex-end',
    paddingBottom: 6,
    minHeight: 40, // reserved even when hidden, so the grid never shifts
  },
  historyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 4, width: 88 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 8 },
  tools: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    paddingTop: 10,
    minHeight: 80,
  },
  helperWrap: {
    position: 'absolute',
    top: -30, // floats just above the buttons, over the bottom edge of the grid
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  helper: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    elevation: 4,
  },
  helperText: { fontSize: 13, fontWeight: '600' },
  numberArea: { minHeight: 70, paddingTop: 8 },
});
