/**
 * REQUIRES: @react-native-community/slider
 * Install with: npm install @react-native-community/slider
 */
import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import RNSlider from '@react-native-community/slider';
import AppText from '../Text/AppText';
import { colors, spacing } from '../../theme';

const Slider = memo(({
  value,
  onValueChange,
  onSlidingStart,
  onSlidingComplete,
  minimumValue = 0,
  maximumValue = 100,
  step = 1,
  minimumTrackTintColor = colors.primary,
  maximumTrackTintColor = colors.gray200,
  thumbTintColor = colors.primary,
  showValue = false,
  valueSuffix = ''
}) => {
  return (
    <View style={styles.container}>
      <RNSlider
        style={styles.slider}
        value={value}
        onValueChange={onValueChange}
        onSlidingStart={onSlidingStart}
        onSlidingComplete={onSlidingComplete}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        minimumTrackTintColor={minimumTrackTintColor}
        maximumTrackTintColor={maximumTrackTintColor}
        thumbTintColor={thumbTintColor}
      />
      {showValue && (
        <AppText size="sm" color={colors.black} style={styles.valueText}>
          {value}{valueSuffix}
        </AppText>
      )}
    </View>
  );
});

Slider.displayName = 'Slider';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  valueText: {
    marginTop: spacing.xs,
  },
});

export default Slider;