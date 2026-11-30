import React, { memo } from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import AppText from '../Text/AppText';
import { colors, radius, spacing, sizes } from '../../theme';
const PrimaryButton = memo(({
  title,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  ...rest
}) => {
  return <TouchableOpacity activeOpacity={0.85} disabled={disabled || loading} style={[styles.button, fullWidth && styles.fullWidth, (disabled || loading) && styles.disabled, style]} {...rest}>
      {loading ? <ActivityIndicator size="small" color={colors.black} /> : <AppText variant="bold" size="md" color={colors.black}>
          {title}
        </AppText>}
    </TouchableOpacity>;
});
PrimaryButton.displayName = 'PrimaryButton';
const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.button,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: sizes.buttonHeight
  },
  fullWidth: {
    width: '100%'
  },
  disabled: {
    opacity: 0.6
  }
});
export default PrimaryButton;
