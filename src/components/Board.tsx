import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from './AppText';
import { colOf, rowOf } from '../sudoku';
import { hasNote } from '../game';
import { useTheme } from '../theme';

type Props = {
  values: number[];
  notes: number[];
  givens: boolean[];
  conflicts: Set<number>;
  selected: number | null;
  highlightDigit: number; // 0 = no same-digit highlight
  flashIndex: number | null; // cell currently lit by the hint flash
  size: number; // full board width in px
  onSelect: (index: number) => void;
};

const NOTE_DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function Board({ values, notes, givens, conflicts, selected, highlightDigit, flashIndex, size, onSelect }: Props) {
  const { colors } = useTheme();
  const cell = Math.floor(size / 9);
  const thick = 2;
  // Same-digit highlight: which digit to highlight is decided by GameScreen.
  const selectedDigit = highlightDigit;

  return (
    <View
      style={[
        styles.board,
        { width: cell * 9 + thick * 2, borderColor: colors.gridThick, borderWidth: thick, backgroundColor: colors.surface },
      ]}
    >
      {Array.from({ length: 9 }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: 9 }, (_, c) => {
            const i = r * 9 + c;
            const isSelected = selected === i;
            // Spec: highlight the selected square's entire row and column.
            const inLine = selected !== null && !isSelected && (rowOf(selected) === r || colOf(selected) === c);
            const value = values[i];
            const sameDigit = selectedDigit !== 0 && value === selectedDigit;
            const bg = flashIndex === i
              ? colors.hintFlash
              : isSelected
              ? colors.selected
              : sameDigit
                ? colors.sameDigitBg
                : inLine
                  ? colors.lineHighlight
                  : colors.surface;
            const isError = conflicts.has(i) && !givens[i];
            // error red always wins so a conflict is never hidden by the highlight
            const textColor = isError ? colors.error : sameDigit ? colors.sameDigit : givens[i] ? colors.given : colors.entry;

            return (
              <Pressable
                key={c}
                onPress={() => onSelect(i)}
                accessibilityRole="button"
                accessibilityLabel={`Row ${r + 1}, column ${c + 1}${value ? `, ${value}` : ', empty'}`}
                style={{
                  width: cell,
                  height: cell,
                  backgroundColor: bg,
                  borderRightWidth: c === 8 ? 0 : c % 3 === 2 ? thick : StyleSheet.hairlineWidth,
                  borderBottomWidth: r === 8 ? 0 : r % 3 === 2 ? thick : StyleSheet.hairlineWidth,
                  borderRightColor: c % 3 === 2 ? colors.gridThick : colors.gridThin,
                  borderBottomColor: r % 3 === 2 ? colors.gridThick : colors.gridThin,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isSelected && (
                  // selected cell gets a slightly heavier stroke than the rest
                  <View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { borderWidth: 2.5, borderColor: colors.accent }]}
                  />
                )}
                {value !== 0 ? (
                  <Text
                    style={{
                      fontSize: cell * 0.58,
                      color: textColor,
                      fontWeight: givens[i] || sameDigit ? '700' : '500',
                    }}
                  >
                    {value}
                  </Text>
                ) : notes[i] !== 0 ? (
                  // Notes: a 3x3 mini grid, 1 top-left through 9 bottom-right.
                  <View style={styles.notes}>
                    {NOTE_DIGITS.map((n) => (
                      <Text
                        key={n}
                        style={{
                          width: '33.33%',
                          height: '33.33%',
                          textAlign: 'center',
                          fontSize: cell * 0.24,
                          lineHeight: cell * 0.31,
                          color: colors.note,
                        }}
                      >
                        {hasNote(notes[i], n) ? n : ''}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center', borderRadius: 4, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  notes: { width: '100%', height: '100%', flexDirection: 'row', flexWrap: 'wrap', padding: 1 },
});

export default memo(Board);
