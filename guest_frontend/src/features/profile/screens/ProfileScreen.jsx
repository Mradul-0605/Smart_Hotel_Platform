import React, { useCallback, useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard'; // <-- REQUIRES: npx expo install expo-clipboard
import { colors, spacing, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import {
  selectProfileHeaderData,
  selectProfileStayInfo,
  selectProfileWifiData,
  selectProfileSettingsItems,
} from '../../../store/selectors/ProfileSelectors';
import { logout } from '../../../store/slices/authSlice';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import StayInfoCard from '../components/StayInfoCard';
import HotelServicesCard from '../components/HotelServicesCard';
import WifiCard from '../components/WifiCard';
import SettingsCard from '../components/SettingsCard';

const ProfileScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const headerData = useAppSelector(selectProfileHeaderData);
  const stayInfo = useAppSelector(selectProfileStayInfo);
  const wifiData = useAppSelector(selectProfileWifiData);
  const settingsItems = useAppSelector(selectProfileSettingsItems);

  const handlePreferencesPress = useCallback(() => {
    navigation.navigate('PreferencesScreen');
  }, [navigation]);

  const handleSecurityPress = useCallback(() => {
    console.log('Security pressed');
  }, []);

  const handleSupportPress = useCallback(() => {
    console.log('Support pressed');
  }, []);

  const handleEditPress = useCallback(() => console.log('Edit profile pressed'), []);

  const handleCopyPassword = useCallback(async () => {
    const password = wifiData.password;
    if (!password) {
      Alert.alert('Error', 'No password to copy.');
      return;
    }
    try {
      await Clipboard.setStringAsync(password);
      Alert.alert('Success', 'Wi‑Fi password copied to clipboard.');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy password. Please try again.');
    }
  }, [wifiData.password]);

  const handleNotificationPress = useCallback(() => {
    navigation.navigate('NotificationScreen');
  }, [navigation]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            dispatch(logout());
          },
        },
      ],
      { cancelable: true }
    );
  }, [dispatch]);

  const settingsWithHandlers = useMemo(() => {
    const handlerMap = {
      preferences: handlePreferencesPress,
      security: handleSecurityPress,
      support: handleSupportPress,
    };
    return settingsItems.map((item) => ({
      ...item,
      onPress: handlerMap[item.id] || undefined,
    }));
  }, [settingsItems, handlePreferencesPress, handleSecurityPress, handleSupportPress]);

  const bottomPadding = sizes.buttonHeight + spacing.lg + insets.bottom;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        variant="profile"
        title={headerData.name}
        subtitle={headerData.username}
        showAvatar
        showNotification
        showEdit
        onNotificationPress={handleNotificationPress}
        onEditPress={handleEditPress}
        notificationCount={headerData.notificationCount}
        avatarUrl={headerData.avatarUrl}
      />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <AppText variant="semiBold" size="md" color={colors.black} style={styles.sectionTitle}>
          Stay Information
        </AppText>
        <StayInfoCard
          room={stayInfo.room}
          floor={stayInfo.floor}
          guests={stayInfo.guests}
          checkIn={stayInfo.checkIn}
          duration={stayInfo.duration}
          checkOut={stayInfo.checkOut}
        />

        <AppText variant="semiBold" size="md" color={colors.black} style={styles.sectionTitle}>
          Hotel Services
        </AppText>
        <HotelServicesCard />

        <AppText variant="semiBold" size="md" color={colors.black} style={styles.sectionTitle}>
          Connectivity
        </AppText>
        <WifiCard
          networkName={wifiData.networkName}
          password={wifiData.password}
          onCopyPress={handleCopyPassword}
        />

        <AppText variant="semiBold" size="md" color={colors.black} style={styles.sectionTitle}>
          Settings
        </AppText>
        <SettingsCard items={settingsWithHandlers} />

        <AppText variant="semiBold" size="md" color={colors.black} style={styles.sectionTitle}>
          Logout
        </AppText>
        <TouchableOpacity onPress={handleLogout} activeOpacity={0.7}>
          <BaseCard elevated padding="base" style={styles.logoutCard}>
            <AppText variant="semiBold" size="md" color={colors.red500} style={styles.logoutText}>
              Logout
            </AppText>
          </BaseCard>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingTop: spacing.sm,
  },
  sectionTitle: {
    paddingHorizontal: spacing.base,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  logoutCard: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.xs,
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  logoutText: {
    textAlign: 'center',
  },
});

export default ProfileScreen;