import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { spacing } from '../../../theme';
const DeviceSection = memo(({
  children
}) => {
  return <View style={styles.container}>{children}</View>;
});
DeviceSection.displayName = 'DeviceSection';
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm
  }
});
export default DeviceSection;
