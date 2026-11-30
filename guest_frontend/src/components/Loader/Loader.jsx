import React, { memo } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors } from '../../theme';
const Loader = memo(({
  size = 'large',
  color = colors.primary
}) => {
  return <View style={styles.container}>
      <ActivityIndicator size={size} color={color} />
    </View>;
});
Loader.displayName = 'Loader';
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
export default Loader;
