import React, { memo } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, shadows, sizes } from '../../theme';
const IconButton = memo(({
  icon,
  size = sizes.iconHuge,
  bgColor = colors.white,
  style,
  disabled = false,
  ...rest
}) => {
  const containerStyle = {
    width: size,
    height: size,
    borderRadius: radius.pill,
    backgroundColor: bgColor,
    ...shadows.small,
    opacity: disabled ? 0.5 : 1
  };
  return <TouchableOpacity activeOpacity={0.85} style={[styles.button, containerStyle, style]} disabled={disabled} accessibilityRole="button" {...rest}>
      {icon}
    </TouchableOpacity>;
});
IconButton.displayName = 'IconButton';
const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center'
  }
});
export default IconButton;
