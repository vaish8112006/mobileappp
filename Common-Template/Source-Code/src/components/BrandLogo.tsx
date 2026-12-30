import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, radii } from '../theme/tokens';

interface BrandMarkProps {
  size?: number;
  variant?: 'tile' | 'plain' | 'light';
}

export function BrandMark({ size = 56, variant = 'tile' }: BrandMarkProps) {
  const strokePrimary = variant === 'plain' ? colors.primary : '#FFFFFF';
  const strokeAccent = variant === 'plain' ? colors.accent : colors.brandHighlight;

  const svg = (
    <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 100 100" fill="none">
      {/* Three ascending timeline bars */}
      <Rect x="24" y="42" width="11" height="22" rx="5.5" fill={strokePrimary} />
      <Rect x="44.5" y="30" width="11" height="34" rx="5.5" fill={strokePrimary} />
      <Rect x="65" y="19" width="11" height="45" rx="5.5" fill={strokePrimary} />
      {/* Horizon beacon dot */}
      <Circle cx="70.5" cy="9" r="6" fill={strokeAccent} />
      {/* Supportive nest cradle arcs */}
      <Path
        d="M17 61 C27 83, 73 83, 83 61"
        stroke={strokePrimary}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <Path
        d="M28 63 C36 75, 64 75, 72 63"
        stroke={strokeAccent}
        strokeWidth="4.8"
        strokeLinecap="round"
      />
    </Svg>
  );

  if (variant === 'plain') {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="Resumenest logo"
        style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      >
        {svg}
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Resumenest logo"
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * (radii.lg / 56)),
          backgroundColor: variant === 'light' ? 'rgba(255,255,255,0.18)' : colors.primary,
        },
      ]}
    >
      {svg}
    </View>
  );
}

interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  subtitle?: string;
}

export function BrandWordmark({
  size = 'md',
  inverted = false,
  subtitle,
}: BrandWordmarkProps) {
  const fontSize = size === 'lg' ? 30 : size === 'sm' ? 19 : 24;
  return (
    <View style={styles.wordmarkWrap}>
      <Text
        style={[
          styles.wordmark,
          { fontSize, color: inverted ? '#FFFFFF' : colors.textPrimary },
        ]}
      >
        Resume
        <Text style={{ color: inverted ? colors.brandHighlight : colors.primary }}>nest</Text>
      </Text>
      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            { color: inverted ? 'rgba(255,255,255,0.86)' : colors.textSecondary },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A333E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  wordmarkWrap: {
    alignItems: 'center',
    gap: 4,
  },
  wordmark: {
    fontWeight: '700',
    letterSpacing: -0.75,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
