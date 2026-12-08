// Pencil / marker number row: buttons 1–9 in one horizontal row.
// The highlighted Marker or Pencil button above it shows which mode is active.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from './AppText';
import { useTheme } from '../theme';

export type PanelKind = 'pencil' | 'marker';

type Props = {
  kind: PanelKind;
  active: (n: number) => boolean; // numbers shown as selected (highlighted + stroked)
  onPick: (n: number) => void;
  // Marker only: remaining[n] = copies of n still missing from the grid. 0 = button disabled.
  remaining?: number[];
};

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function NumberPanel({ kind, active, onPick, remaining }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row} accessibilityLabel={kind === 'pencil' ? 'Pencil numbers' : 'Marker numbers'}>
      {DIGITS.map((n) => {
        const on = active(n);
        const left = remaining?.[n];
        const used = left === 0;
        return (
          <Pressable
            key={n}
            onPress={() => onPick(n)}
            disabled={used}
            accessibilityRole="button"
            accessibilityState={{ selected: on, disabled: used }}
            accessibilityLabel={left === undefined ? `${n}` : `${n}, ${left} remaining`}
            style={({ pressed }) => [
              styles.key,
              {
                backgroundColor: used ? colors.background : on ? colors.accentSoft : colors.surface,
                borderColor: on ? colors.accent : colors.gridThin,
                borderWidth: on ? 2.5 : 1,
                opacity: pressed ? 0.7 : 1,
                elevation: used ? 0 : 1,
                shadowOpacity: used ? 0 : 0.08,
              },
            ]}
          >
            {/* main digit stays centered; the count sits top-right like a superscript */}
            <Text style={[styles.keyText, { color: used ? colors.disabled : on ? colors.accent : colors.text }]}>{n}</Text>
            {left !== undefined && (
              <Text style={[styles.sup, { color: used ? colors.disabled : colors.textMuted }]}>{left}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, width: '100%' },
  key: {
    flex: 1,
    aspectRatio: 0.8,
    maxHeight: 60,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  keyText: { fontSize: 22, fontWeight: '600' },
  sup: { position: 'absolute', top: 3, right: 5, fontSize: 11, fontWeight: '600' },
});
