import React, { memo, useCallback, useEffect, useRef } from 'react';
import { TouchableWithoutFeedback, Animated, StyleSheet, View } from 'react-native';
import { colors, spacing, radius, shadows } from '../../theme';
const TOGGLE_DIMENSIONS = {
  small: {
    width: 40,
    height: 24,
    thumbSize: 18
  },
  medium: {
    width: 50,
    height: 30,
    thumbSize: 24
  },
  large: {
    width: 60,
    height: 36,
    thumbSize: 28
  }
};
const ToggleSwitch = memo(({
  value,
  onValueChange,
  disabled = false,
  activeColor = colors.primary,
  inactiveColor = colors.gray300,
  thumbColor = colors.white,
  size = 'medium'
}) => {
  const {
    width,
    height,
    thumbSize
  } = TOGGLE_DIMENSIONS[size];
  const trackPadding = spacing.xxs;

  // Maximum translation so thumb sits at the right edge with equal padding.
  const maxTranslate = width - thumbSize - trackPadding * 2;
  const translateX = useRef(new Animated.Value(value ? maxTranslate : 0)).current;
  useEffect(() => {
    Animated.spring(translateX, {
      toValue: value ? maxTranslate : 0,
      useNativeDriver: false
    }).start();
  }, [value, maxTranslate, translateX]);
  const toggle = useCallback(() => {
    if (disabled) return;
    onValueChange(!value);
  }, [value, onValueChange, disabled]);
  return <TouchableWithoutFeedback onPress={toggle} disabled={disabled} accessibilityRole="switch" accessibilityState={{
    checked: value,
    disabled
  }}>
      <View style={[styles.track, {
      width,
      height,
      borderRadius: radius.pill,
      backgroundColor: value ? activeColor : inactiveColor,
      padding: trackPadding
    }, disabled && styles.trackDisabled]}>
        <Animated.View style={[styles.thumb, {
        left: trackPadding,
        width: thumbSize,
        height: thumbSize,
        borderRadius: radius.pill,
        backgroundColor: thumbColor,
        transform: [{
          translateX
        }],
      }]} />
      </View>
    </TouchableWithoutFeedback>;
});
ToggleSwitch.displayName = 'ToggleSwitch';
const styles = StyleSheet.create({
  track: {
    justifyContent: 'center'
  },
  trackDisabled: {
    opacity: 0.5
  },
  thumb: {
    position: 'absolute'
    // left will be set dynamically inline
  }
});
export default ToggleSwitch;
