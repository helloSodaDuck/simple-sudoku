// Icon button used for marker / pencil / erase / hint.
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Text from './AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';

type Props = {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  // Called when a disabled button is tapped (used to show a helper message).
  // The button stays tappable for this, but looks and reports as disabled.
  onDisabledPress?: () => void;
  emphasized?: boolean; // stroke + highlight when its panel is open
  width?: number;
};

export default function ToolButton({ icon, label, onPress, disabled, onDisabledPress, emphasized, width = 84 }: Props) {
  const { colors } = useTheme();
  const tint = disabled ? colors.disabled : emphasized ? colors.accent : colors.text;
  return (
    <Pressable
      onPress={disabled ? onDisabledPress : onPress}
      disabled={disabled && !onDisabledPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected: !!emphasized }}
      style={({ pressed }) => [
        styles.button,
        {
          width,
          backgroundColor: emphasized ? colors.accentSoft : 'transparent',
          borderColor: emphasized ? colors.accent : 'transparent',
          opacity: pressed && !disabled ? 0.6 : 1,
        },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={28} color={tint} />
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 2.5,
  },
  label: { fontSize: 12, marginTop: 2, fontWeight: '500' },
});
