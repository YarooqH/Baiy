import React from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import { useThemeColors } from '../context/ThemeColorsContext';

interface AmountTextProps {
  amount: string;
  color?: string;
  style?: TextStyle;
  size?: 'small' | 'medium' | 'large' | 'xlarge';
  fontWeight?: '300' | '400' | '500' | '600' | '700';
}

export const AmountText: React.FC<AmountTextProps> = ({
  amount,
  color,
  style,
  size = 'medium',
  fontWeight = '700'
}) => {
  const colors = useThemeColors();

  const getFontSize = () => {
    switch (size) {
      case 'small': return 14;
      case 'medium': return 18;
      case 'large': return 32;
      case 'xlarge': return 48;
      default: return 18;
    }
  };

  // Calculate font size based on text length to prevent overflow
  const calculateFontSize = () => {
    const baseSize = getFontSize();
    const length = amount.length;

    // Reduce font size for longer amounts
    if (length > 15) return baseSize * 0.7;
    if (length > 12) return baseSize * 0.8;
    if (length > 10) return baseSize * 0.9;
    return baseSize;
  };

  const fontSize = calculateFontSize();

  return (
    <Text
      style={[
        styles.amount,
        {
          color: color || colors.onSurface,
          fontSize,
          fontWeight,
          fontFamily: 'SpaceGrotesk_600SemiBold',
        },
        style,
      ]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
    >
      {amount}
    </Text>
  );
};

const styles = StyleSheet.create({
  amount: {
    letterSpacing: -0.5,
  },
});
