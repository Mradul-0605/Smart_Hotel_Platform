import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing, shadows } from '../../theme';
const BaseCard = memo(({
  elevated = true,
  padding = 'base',
  style,
  children,
  ...rest
}) => {
  return <View style={[styles.card, elevated && styles.elevated, {
    padding: spacing[padding]
  }, style]} {...rest}>
      {children}
    </View>;
});
BaseCard.displayName = 'BaseCard';
const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card
  },
  elevated: {
    ...shadows.small
  }
});
export default BaseCard;
