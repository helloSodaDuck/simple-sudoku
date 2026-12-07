// Drop-in replacement for React Native's <Text> that renders everything in Lato.
// Custom fonts ignore fontWeight on Android, so the weight is mapped to a Lato file instead.
import React from 'react';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';

export const LATO = {
  regular: 'Lato_400Regular',
  bold: 'Lato_700Bold',
  black: 'Lato_900Black',
};

export function latoFor(weight: TextStyle['fontWeight']): string {
  const w = String(weight ?? '400');
  if (w === 'bold' || w === '600' || w === '700') return LATO.bold;
  if (w === '800' || w === '900') return LATO.black;
  return LATO.regular;
}

export default function AppText({ style, ...rest }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  return <Text {...rest} style={[flat, { fontFamily: latoFor(flat.fontWeight), fontWeight: 'normal' }]} />;
}
