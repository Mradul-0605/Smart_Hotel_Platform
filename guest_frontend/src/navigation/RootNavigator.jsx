import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { restoreSession, logout, clearError } from '../store/slices/authSlice';
import { fetchRoomData } from '../store/slices/roomSlice';
import BottomTabNavigator from './BottomTabNavigator';
import LoginScreen from '../features/auth/screens/LoginScreen';
import WaitingScreen from '../features/auth/screens/WaitingScreen';
import AppText from '../components/Text/AppText';
import PrimaryButton from '../components/Button/PrimaryButton';
import { colors, spacing } from '../theme';

const Stack = createNativeStackNavigator();

const RetryScreen = () => {
  const dispatch = useAppDispatch();
  const { loading, sessionError } = useAppSelector((state) => state.auth);

  const handleRetry = () => {
    dispatch(clearError());
    dispatch(restoreSession());
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <View style={styles.retryContainer}>
      <AppText variant="bold" size="xl" style={styles.retryTitle}>Connection Error</AppText>
      <AppText size="md" color={colors.gray500} style={styles.retryMessage}>
        {sessionError || 'Unable to validate your session. Please check your network and try again.'}
      </AppText>
      <PrimaryButton
        title={loading ? 'Checking...' : 'Retry'}
        onPress={handleRetry}
        disabled={loading}
        style={styles.retryButton}
      />
      <TouchableOpacity onPress={handleLogout} style={styles.retryLogout}>
        <AppText size="md" color={colors.primary}>Logout</AppText>
      </TouchableOpacity>
    </View>
  );
};

const RootNavigator = () => {
  const dispatch = useAppDispatch();
  const {
    isAuthenticated,
    bootstrapped,
    hasActiveStay,
    loading,
    sessionError,
  } = useAppSelector((state) => state.auth);

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  // Fetch room data when authenticated and has active stay
  useEffect(() => {
    if (isAuthenticated && hasActiveStay) {
      dispatch(fetchRoomData());
    }
  }, [isAuthenticated, hasActiveStay, dispatch]);

  if (!bootstrapped) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (sessionError && !isAuthenticated) {
    return <RetryScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated && hasActiveStay ? (
        <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
      ) : isAuthenticated && !hasActiveStay ? (
        <Stack.Screen name="Waiting" component={WaitingScreen} />
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background || '#fff' },
  retryContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.background || '#fff' },
  retryTitle: { marginBottom: spacing.md, textAlign: 'center' },
  retryMessage: { textAlign: 'center', marginBottom: spacing.lg },
  retryButton: { width: '100%', maxWidth: 300 },
  retryLogout: { marginTop: spacing.md },
});

export default RootNavigator;