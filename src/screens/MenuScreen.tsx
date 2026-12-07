import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DIFFICULTIES, type Difficulty } from '../sudoku';
import type { SavedGame } from '../storage';
import { formatTime } from '../game';
import { SettingsModal } from '../components/Modals';
import { useTheme } from '../theme';

type Props = {
  resumable: SavedGame | null;
  savedCount: number;
  onNewGame: (d: Difficulty) => void;
  onResume: () => void;
  onPrevious: () => void;
};

export default function MenuScreen({ resumable, savedCount, onNewGame, onResume, onPrevious }: Props) {
  const { colors, mode } = useTheme();
  const [choosing, setChoosing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const onAccent = mode === 'dark' ? '#1B2433' : '#FFFFFF';

  const Btn = ({ label, sub, onPress, primary }: { label: string; sub?: string; onPress: () => void; primary?: boolean }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: primary ? colors.accent : colors.surface,
          borderColor: primary ? colors.accent : colors.gridThin,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[styles.btnText, { color: primary ? onAccent : colors.text }]}>{label}</Text>
      {sub ? <Text style={[styles.btnSub, { color: primary ? onAccent : colors.textMuted }]}>{sub}</Text> : null}
    </Pressable>
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <Pressable style={styles.gear} onPress={() => setSettingsOpen(true)} hitSlop={10} accessibilityLabel="Settings">
        <MaterialCommunityIcons name="cog-outline" size={26} color={colors.text} />
      </Pressable>

      <View style={styles.center}>
        <Text style={[styles.title, { color: colors.text }]}>Sudoku</Text>

        <View style={styles.buttons}>
          {resumable && (
            <Btn
              label="Resume"
              sub={`${resumable.difficulty[0].toUpperCase() + resumable.difficulty.slice(1)} · ${formatTime(resumable.seconds)}`}
              onPress={onResume}
              primary
            />
          )}

          {!choosing ? (
            <Btn label="New Game" onPress={() => setChoosing(true)} primary={!resumable} />
          ) : (
            <View style={[styles.difficultyBox, { borderColor: colors.gridThin, backgroundColor: colors.surface }]}>
              <View style={styles.diffHeader}>
                <Text style={[styles.diffTitle, { color: colors.text }]}>Choose difficulty</Text>
                <Pressable onPress={() => setChoosing(false)} hitSlop={10} accessibilityLabel="Close">
                  <MaterialCommunityIcons name="close" size={20} color={colors.textMuted} />
                </Pressable>
              </View>
              {DIFFICULTIES.map((d) => (
                <Btn key={d} label={d[0].toUpperCase() + d.slice(1)} onPress={() => onNewGame(d)} />
              ))}
            </View>
          )}

          {/* deliberately low-key: small, no fill */}
          {savedCount > 0 && (
            <Pressable
              onPress={onPrevious}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.smallBtn, { borderColor: colors.gridThin, opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={[styles.smallBtnText, { color: colors.textMuted }]}>Previous games ({savedCount})</Text>
            </Pressable>
          )}
        </View>
      </View>

      <SettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  gear: { position: 'absolute', top: 56, right: 20, zIndex: 2 },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  title: { fontSize: 44, fontWeight: '800', textAlign: 'center', marginBottom: 40, letterSpacing: 1 },
  buttons: { gap: 14, width: '100%', maxWidth: 380, alignSelf: 'center' },
  btn: { borderRadius: 14, borderWidth: 1, paddingVertical: 14, alignItems: 'center' },
  btnText: { fontSize: 18, fontWeight: '600' },
  btnSub: { fontSize: 13, marginTop: 2 },
  smallBtn: {
    alignSelf: 'center',
    marginTop: 10,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
  },
  smallBtnText: { fontSize: 14, fontWeight: '500' },
  difficultyBox: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  diffHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  diffTitle: { fontSize: 15, fontWeight: '600' },
});
