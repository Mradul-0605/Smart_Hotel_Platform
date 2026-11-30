import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppText from '../Text/AppText';
import { colors, spacing, radius } from '../../theme';
const SegmentedControl = memo(({
  items,
  selectedValue,
  onChange,
  disabled = false,
  style
}) => {
  const safeItems = items ?? [];
  return <View style={[styles.container, style]}>
      {safeItems.map(item => {
      const isSelected = item.value === selectedValue;
      return <TouchableOpacity key={`${item.value}-${item.label}`} style={[styles.segment, isSelected && styles.segmentSelected, disabled && styles.segmentDisabled]} onPress={() => onChange(item.value)} disabled={disabled} activeOpacity={0.85} accessibilityLabel={item.label} accessibilityRole="button" accessibilityState={{
        selected: isSelected,
        disabled
      }}>
            <AppText size="sm" color={isSelected ? colors.white : colors.black} variant={isSelected ? 'semiBold' : 'regular'}>
              {item.label}
            </AppText>
          </TouchableOpacity>;
    })}
    </View>;
});
SegmentedControl.displayName = 'SegmentedControl';
const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.gray200,
    borderRadius: radius.pill,
    padding: spacing.xxs
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  segmentSelected: {
    backgroundColor: colors.primary
    // shadow removed to match Figma
  },
  segmentDisabled: {
    opacity: 0.4
  }
});
export default SegmentedControl;
