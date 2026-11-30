import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { restoreSession, logout, clearError } from '../../../store/slices/authSlice';
import AppText from '../../../components/Text/AppText';
import PrimaryButton from '../../../components/Button/PrimaryButton';
import { colors, spacing } from '../../../theme';

const WaitingScreen = () => {
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state) => state.auth);
  const [refreshLoading, setRefreshLoading] = useState(false);

  const handleRefresh = async () => {
    setRefreshLoading(true);
    dispatch(clearError());
    await dispatch(restoreSession());
    setRefreshLoading(false);
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  const isLoading = loading || refreshLoading;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <AppText variant="bold" size="xl" style={styles.title}>Waiting for Check‑in</AppText>
        <AppText size="md" color={colors.gray500} style={styles.message}>
          Your room is not yet assigned. Please check in at the front desk.
        </AppText>
        {error ? (
          <AppText size="sm" color={colors.error || 'red'} style={styles.error}>
            {error}
          </AppText>
        ) : null}
        <View style={styles.actions}>
          <PrimaryButton
            title={isLoading ? 'Checking...' : 'Refresh'}
            onPress={handleRefresh}
            disabled={isLoading}
            style={styles.button}
          />
          <PrimaryButton
            title="Logout"
            onPress={handleLogout}
            disabled={isLoading}
            style={[styles.button, styles.logoutButton]}
          />
        </View>
        {isLoading && <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background || '#fff' },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  title: { marginBottom: spacing.md, textAlign: 'center' },
  message: { textAlign: 'center', marginBottom: spacing.lg },
  error: { textAlign: 'center', marginBottom: spacing.md },
  actions: { width: '100%', maxWidth: 300 },
  button: { marginBottom: spacing.md },
  logoutButton: { backgroundColor: colors.error || 'red' },
  spinner: { marginTop: spacing.sm },
});

export default WaitingScreen;