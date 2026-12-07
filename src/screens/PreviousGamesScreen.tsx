import React, { useEffect } from 'react';
import { BackHandler, FlatList, Pressable, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { SavedGame } from '../storage';
import { formatTime } from '../game';
import { useTheme } from '../theme';

type Props = { games: SavedGame[]; onOpen: (g: SavedGame) => void; onBack: () => void };

// Last-played date and time without seconds, in the phone's own format, e.g. "Dec 7, 2026, 1:26 PM".
const formatDate = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

// Lists unfinished games only (completed games are deleted), newest first, max 10.
export default function PreviousGamesScreen({ games, onOpen, onBack }: Props) {
  const { colors } = useTheme();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={10} accessibilityLabel="Back">
          <MaterialCommunityIcons name="arrow-left" size={26} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Previous Games</Text>
        <View style={{ width: 26 }} />
      </View>
      <FlatList
        data={games}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={<Text style={{ color: colors.textMuted, textAlign: 'center' }}>No unfinished games.</Text>}
        renderItem={({ item }) => {
          const filled = item.values.filter((v) => v !== 0).length;
          return (
            <Pressable
              onPress={() => onOpen(item)}
              style={({ pressed }) => [
                styles.item,
                { backgroundColor: colors.surface, borderColor: colors.gridThin, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  {item.difficulty[0].toUpperCase() + item.difficulty.slice(1)}
                </Text>
                <Text style={{ color: colors.textMuted, marginTop: 2 }}>
                  {formatDate(item.updatedAt)} · {Math.round((filled / 81) * 100)}% Complete
                </Text>
              </View>
              <Text style={[styles.time, { color: colors.text }]}>{formatTime(item.seconds)}</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  title: { fontSize: 20, fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 14, borderWidth: 1 },
  itemTitle: { fontSize: 17, fontWeight: '600' },
  time: { fontSize: 16, fontVariant: ['tabular-nums'] },
});
