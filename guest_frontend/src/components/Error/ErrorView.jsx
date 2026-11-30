import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '../Text/AppText';
import PrimaryButton from '../Button/PrimaryButton';
import { spacing, colors } from '../../theme';
const ErrorView = memo(({
  error = 'Something went wrong. Please try again.',
  onRetry
}) => {
  return <View style={styles.container}>
      <AppText variant="semiBold" size="lg" color={colors.black} style={styles.title}>
        Oops!
      </AppText>
      <AppText size="md" color="#6B7280" style={styles.message}>
        {error}
      </AppText>
      {onRetry && <PrimaryButton title="Retry" onPress={onRetry} style={styles.button} />}
    </View>;
});
ErrorView.displayName = 'ErrorView';
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl
  },
  title: {
    marginBottom: spacing.xs
  },
  message: {
    textAlign: 'center',
    marginBottom: spacing.xl
  },
  button: {
    minWidth: 120
  }
});
export default ErrorView;
