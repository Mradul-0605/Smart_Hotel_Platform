import React, { memo } from 'react';
import { Text, StyleSheet } from 'react-native';
import { colors, typography } from '../../theme';
const AppText = memo(({
  variant = 'regular',
  size = 'md',
  color = colors.black,
  style,
  ...rest
}) => {
  return <Text style={[styles.text, {
    fontFamily: typography.fontFamily,
    fontWeight: typography.weights[variant],
    fontSize: typography.sizes[size],
    color
  }, style]} {...rest} />;
});
AppText.displayName = 'AppText';
const styles = StyleSheet.create({
  text: {
    includeFontPadding: false,
    textAlignVertical: 'center'
  }
});
export default AppText;
