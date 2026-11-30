import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '../Text/AppText';
import { spacing, colors } from '../../theme';
const EmptyState = memo(({
  title = 'No Data',
  message = 'Nothing to display here.',
  icon
}) => {
  return <View style={styles.container}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <AppText variant="semiBold" size="lg" color={colors.black} style={styles.title}>
        {title}
      </AppText>
      <AppText size="md" color={colors.gray500} style={styles.message}>
        {message}
      </AppText>
    </View>;
});
EmptyState.displayName = 'EmptyState';
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl
  },
  icon: {
    marginBottom: spacing.base
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs
  },
  message: {
    textAlign: 'center'
  }
});
export default EmptyState;
