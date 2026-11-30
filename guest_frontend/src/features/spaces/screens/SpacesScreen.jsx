import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Power, PowerOff } from 'lucide-react-native';
import { colors, spacing, radius, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import {
  selectSpacesHeaderData,
  selectSpacesSections,
} from '../../../store/selectors/spacesSelectors';
import { selectAllDevices, controlDevice, updateDeviceState } from '../../../store/slices/deviceSlice';
import { selectRoomLoading, selectRoomError, fetchRoomData } from '../../../store/slices/roomSlice';
import AppText from '../../../components/Text/AppText';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import SpaceCard from '../components/SpaceCard';
import Loader from '../../../components/Loader/Loader';
import ErrorView from '../../../components/Error/ErrorView';
import EmptyState from '../../../components/Empty/EmptyState';
import { DoorIcon } from '../../../assets/icons';

const SpacesScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchRoomData());
  }, [dispatch]);

  const headerData = useAppSelector(selectSpacesHeaderData);
  const sections = useAppSelector(selectSpacesSections);
  const allDevices = useAppSelector(selectAllDevices);
  const loading = useAppSelector(selectRoomLoading);
  const error = useAppSelector(selectRoomError);

  const sectionData = useMemo(() => {
    if (!sections || !allDevices) return {};
    const map = {};
    sections.forEach(section => {
      const sectionDevices = allDevices.filter(d => d.sectionId === section.id);
      const deviceCount = sectionDevices.length;
      const climateDevice = sectionDevices.find(d => d.category === 'climate');
      const temperature = climateDevice?.state?.temperature ?? null;
      map[section.id] = { deviceCount, temperature };
    });
    return map;
  }, [sections, allDevices]);

  const handleSpacePress = useCallback(
    (id) => {
      navigation.navigate('SpaceDetailScreen', { spaceId: id });
    },
    [navigation]
  );

  const getDeviceState = useCallback((deviceId) => {
    const device = allDevices.find(d => d.id === deviceId);
    return device ? { ...device.state } : null;
  }, [allDevices]);

  const handleAllOn = useCallback(async () => {
    if (isGlobalLoading) return;
    setIsGlobalLoading(true);

    const controllable = allDevices.filter(d => d.category !== 'other');
    if (controllable.length === 0) {
      Alert.alert('Info', 'No controllable devices in this room.');
      setIsGlobalLoading(false);
      return;
    }

    const commands = controllable.map(device => {
      let action, value;
      if (device.category === 'curtain') {
        action = 'set_position';
        value = 100;
      } else {
        action = 'turn_on';
      }
      const previousState = getDeviceState(device.id);
      return { deviceId: device.id, action, value, previousState };
    });

    // Optimistically update all devices
    commands.forEach(({ deviceId, action, value }) => {
      let newState;
      if (value !== undefined && value !== null) {
        // Curtain
        newState = { isOpen: true, position: value };
      } else {
        newState = { isOn: true };
      }
      dispatch(updateDeviceState({ id: deviceId, state: newState }));
    });

    const results = await Promise.allSettled(
      commands.map(({ deviceId, action, value, previousState }) =>
        dispatch(controlDevice({ deviceId, action, value, previousState })).unwrap()
      )
    );

    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      Alert.alert('Partial Failure', `${failures.length} of ${commands.length} devices failed to turn ON.`);
    }

    // Reconcile with backend
    await dispatch(fetchRoomData()).catch(() => {});
    setIsGlobalLoading(false);
  }, [isGlobalLoading, allDevices, dispatch, getDeviceState]);

  const handleAllOff = useCallback(async () => {
    if (isGlobalLoading) return;
    setIsGlobalLoading(true);

    const controllable = allDevices.filter(d => d.category !== 'other');
    if (controllable.length === 0) {
      Alert.alert('Info', 'No controllable devices in this room.');
      setIsGlobalLoading(false);
      return;
    }

    const commands = controllable.map(device => {
      let action, value;
      if (device.category === 'curtain') {
        action = 'set_position';
        value = 0;
      } else {
        action = 'turn_off';
      }
      const previousState = getDeviceState(device.id);
      return { deviceId: device.id, action, value, previousState };
    });

    // Optimistically update all devices
    commands.forEach(({ deviceId, action, value }) => {
      let newState;
      if (value !== undefined && value !== null) {
        // Curtain
        newState = { isOpen: false, position: value };
      } else {
        newState = { isOn: false };
      }
      dispatch(updateDeviceState({ id: deviceId, state: newState }));
    });

    const results = await Promise.allSettled(
      commands.map(({ deviceId, action, value, previousState }) =>
        dispatch(controlDevice({ deviceId, action, value, previousState })).unwrap()
      )
    );

    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      Alert.alert('Partial Failure', `${failures.length} of ${commands.length} devices failed to turn OFF.`);
    }

    // Reconcile with backend
    await dispatch(fetchRoomData()).catch(() => {});
    setIsGlobalLoading(false);
  }, [isGlobalLoading, allDevices, dispatch, getDeviceState]);

  const handleNotificationPress = useCallback(() => {
    navigation.navigate('HomeStack', { screen: 'NotificationScreen' });
  }, [navigation]);

  const handleRetry = useCallback(() => {
    dispatch(fetchRoomData());
  }, [dispatch]);

  const renderSpaceCard = useCallback(
    ({ item }) => {
      const data = sectionData[item.id] || { deviceCount: 0, temperature: null };
      return (
        <SpaceCard
          id={item.id}
          roomName={item.name}
          deviceCount={data.deviceCount}
          temperature={data.temperature}
          onPress={handleSpacePress}
        />
      );
    },
    [handleSpacePress, sectionData]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  const bottomPadding = sizes.buttonHeight + spacing.lg + insets.bottom;

  if (loading && sections.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={headerData.title}
          subtitle={headerData.subtitle}
          showAvatar
          showNotification
          avatarUrl={headerData.avatarUrl}
          notificationCount={headerData.notificationCount}
          onNotificationPress={handleNotificationPress}
        />
        <Loader />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={headerData.title}
          subtitle={headerData.subtitle}
          showAvatar
          showNotification
          avatarUrl={headerData.avatarUrl}
          notificationCount={headerData.notificationCount}
          onNotificationPress={handleNotificationPress}
        />
        <ErrorView error={error} onRetry={handleRetry} />
      </SafeAreaView>
    );
  }

  if (sections.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={headerData.title}
          subtitle={headerData.subtitle}
          showAvatar
          showNotification
          avatarUrl={headerData.avatarUrl}
          notificationCount={headerData.notificationCount}
          onNotificationPress={handleNotificationPress}
        />
        <EmptyState
          title="No Spaces Available"
          message="Your room has no configured sections."
          icon={<DoorIcon size={48} color={colors.gray400} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title={headerData.title}
        subtitle={headerData.subtitle}
        showAvatar
        showNotification
        avatarUrl={headerData.avatarUrl}
        notificationCount={headerData.notificationCount}
        onNotificationPress={handleNotificationPress}
      />

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.actionButton, isGlobalLoading && styles.actionButtonDisabled]}
          onPress={handleAllOn}
          disabled={isGlobalLoading}
        >
          <View style={styles.actionContent}>
            <Power size={20} color={isGlobalLoading ? colors.gray400 : colors.white} />
            <AppText variant="semiBold" size="md" color={isGlobalLoading ? colors.gray400 : colors.white} style={styles.actionText}>
              All ON
            </AppText>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonSecondary, isGlobalLoading && styles.actionButtonDisabled]}
          onPress={handleAllOff}
          disabled={isGlobalLoading}
        >
          <View style={styles.actionContent}>
            <PowerOff size={20} color={isGlobalLoading ? colors.gray400 : colors.black} />
            <AppText variant="semiBold" size="md" color={isGlobalLoading ? colors.gray400 : colors.black} style={styles.actionText}>
              All OFF
            </AppText>
          </View>
        </TouchableOpacity>
      </View>

      <FlatList
        data={sections}
        renderItem={renderSpaceCard}
        keyExtractor={keyExtractor}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    marginBottom: spacing.md,
  },
  actionButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radius.button,
    paddingVertical: spacing.sm,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
  },
  actionButtonSecondary: {
    backgroundColor: colors.gray200,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    marginLeft: spacing.md,
  },
  listContent: {
    // paddingBottom applied dynamically
  },
});

export default SpacesScreen;