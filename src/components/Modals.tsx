// Settings, erase confirmation and success pop-ups.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import Text, { LATO } from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { formatTime } from '../game';

function Card({ visible, onClose, children }: { visible: boolean; onClose?: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          {onClose && (
            <Pressable onPress={onClose} hitSlop={12} style={styles.x} accessibilityLabel="Close">
              <MaterialCommunityIcons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          )}
          {children}
        </View>
      </View>
    </Modal>
  );
}

function Button({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  const { colors, mode } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: primary ? colors.accent : colors.background,
          borderColor: primary ? colors.accent : colors.gridThin,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={[styles.btnText, { color: primary ? (mode === 'dark' ? '#1B2433' : '#FFFFFF') : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

// ---------- Toggle switch (shared by every setting) ----------
// On = knob right + accent fill + visible stroke. Off = knob left, plain track, no stroke.
function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const { colors } = useTheme();
  const x = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(x, { toValue: on ? 1 : 0, duration: 160, useNativeDriver: true }).start();
  }, [on, x]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      hitSlop={6}
      style={[
        styles.track,
        { backgroundColor: on ? colors.accentSoft : colors.background, borderColor: on ? colors.accent : 'transparent' },
      ]}
    >
      <Animated.View
        style={[
          styles.knob,
          {
            backgroundColor: on ? colors.accent : colors.textMuted,
            transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [2, 30] }) }],
          },
        ]}
      />
    </Pressable>
  );
}

function SettingRow({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.settingRow}>
      <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
      <Toggle on={on} onPress={onPress} label={label} />
    </View>
  );
}

// `current` is passed only from the game screen: the in-game settings always show the
// current game's difficulty and time; settings opened from the menu never do.
export function SettingsModal({
  visible,
  onClose,
  current,
}: {
  visible: boolean;
  onClose: () => void;
  current?: { seconds: number; difficulty: string; hintsUsed: number };
}) {
  const { colors, mode, setMode, prefs, setPref } = useTheme();
  return (
    <Card visible={visible} onClose={onClose}>
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      {current && (
        <View style={[styles.timeBox, { backgroundColor: colors.background }]}>
          <View>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>Current game</Text>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 2 }}>
              {current.difficulty[0].toUpperCase() + current.difficulty.slice(1)}
            </Text>
            {current.hintsUsed > 0 && (
              <Text style={{ color: colors.textMuted, fontSize: 14, marginTop: 2 }}>Hints used: {current.hintsUsed}</Text>
            )}
          </View>
          <Text style={[styles.timeValue, { color: colors.text }]}>{formatTime(current.seconds)}</Text>
        </View>
      )}
      <SettingRow label="Light mode" on={mode === 'light'} onPress={() => setMode(mode === 'light' ? 'dark' : 'light')} />
      <SettingRow
        label="Show remaining number count"
        on={prefs.showRemaining}
        onPress={() => setPref('showRemaining', !prefs.showRemaining)}
      />
      <SettingRow label="Display timer in-game" on={prefs.showTimer} onPress={() => setPref('showTimer', !prefs.showTimer)} />
      <SettingRow
        label="Keep pencil selected for short duration"
        on={prefs.keepPencil}
        onPress={() => setPref('keepPencil', !prefs.keepPencil)}
      />
      <SettingRow label="Show hint button" on={prefs.showHint} onPress={() => setPref('showHint', !prefs.showHint)} />
      <Button label="Done" onPress={onClose} primary />
    </Card>
  );
}

export function ConfirmEraseModal({ visible, onYes, onNo }: { visible: boolean; onYes: () => void; onNo: () => void }) {
  const { colors } = useTheme();
  return (
    <Card visible={visible} onClose={onNo}>
      {/* top margin keeps the question clear of the close (x) button */}
      <Text style={[styles.body, { color: colors.text, marginTop: 20 }]}>Are you sure you want to erase this square?</Text>
      <View style={styles.btnRow}>
        <View style={{ flex: 1 }}>
          <Button label="Yes" onPress={onYes} primary />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="No" onPress={onNo} />
        </View>
      </View>
    </Card>
  );
}

// ---------- Success with exploding numbers ----------
const PARTICLES = 24;

export function SuccessModal({
  visible,
  seconds,
  difficulty,
  onComplete,
}: {
  visible: boolean;
  seconds: number;
  difficulty: string;
  onComplete: () => void;
}) {
  const { colors } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const [showButton, setShowButton] = useState(false);

  const particles = useMemo(
    () =>
      Array.from({ length: PARTICLES }, (_, k) => {
        const angle = (k / PARTICLES) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 90 + Math.random() * 70;
        return { n: 1 + (k % 9), dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, spin: (Math.random() - 0.5) * 720 };
      }),
    [visible], // new burst each time it opens
  );

  useEffect(() => {
    if (!visible) return;
    setShowButton(false);
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 2000, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const t = setTimeout(() => setShowButton(true), 2000); // animation runs 2 seconds
    return () => clearTimeout(t);
  }, [visible, progress]);

  return (
    <Card visible={visible}>
      <View style={styles.burst} pointerEvents="none">
        {particles.map((p, k) => (
          <Animated.Text
            key={k}
            style={{
              position: 'absolute',
              fontSize: 16,
              fontFamily: LATO.bold,
              color: k % 2 ? colors.accent : colors.entry,
              opacity: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
                { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              ],
            }}
          >
            {p.n}
          </Animated.Text>
        ))}
      </View>
      <Text style={[styles.success, { color: colors.text }]}>Success!</Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>
        {difficulty[0].toUpperCase() + difficulty.slice(1)} · {formatTime(seconds)}
      </Text>
      <View style={{ height: 48, justifyContent: 'center' }}>
        {showButton && <Button label="Complete" onPress={onComplete} primary />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 452, // fits inside the 500px app column with margins
    borderRadius: 20, padding: 24, gap: 18 },
  x: { position: 'absolute', top: 12, right: 12, padding: 4, zIndex: 2 },
  title: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 16, textAlign: 'center', lineHeight: 22 },
  success: { fontSize: 34, fontWeight: '800', textAlign: 'center' },
  btnRow: { flexDirection: 'row', gap: 12 },
  btn: { height: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 16, fontWeight: '600' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  settingLabel: { fontSize: 16, flex: 1 },
  timeBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 12 },
  timeValue: { fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { width: 60, height: 32, borderRadius: 16, borderWidth: 2, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12 },
  burst: { position: 'absolute', top: '50%', left: '50%', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
});
