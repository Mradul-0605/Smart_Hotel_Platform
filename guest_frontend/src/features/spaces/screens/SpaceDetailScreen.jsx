import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView, ScrollView, View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Power, PowerOff } from 'lucide-react-native';
import { colors, spacing, radius, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import {
  updateDeviceState,
  updateDevicesState,
  controlDevice,
  lightingMasterControl,
  selectDeviceLoadingMap,
  selectAllDevices,
} from '../../../store/slices/deviceSlice';
import { fetchRoomData, selectRoomLoading, selectRoomError, selectRoomSections } from '../../../store/slices/roomSlice';
import {
  selectSpaceDetailHeader,
  selectLightingCards,
  selectClimateCards,
  selectFanCards,
  selectCurtainCards,
} from '../../../store/selectors/spaceDetailSelectors';
import { selectExperiences, selectExperience, setSelectedExperience } from '../../../store/slices/experienceSlice';
import AppText from '../../../components/Text/AppText';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import DeviceSection from '../components/DeviceSection';
import LightingCard from '../components/LightingCard';
import ClimateCard from '../components/ClimateCard';
import FanCard from '../components/FanCard';
import CurtainCard from '../components/CurtainCard';
import Loader from '../../../components/Loader/Loader';
import ErrorView from '../../../components/Error/ErrorView';
import EmptyState from '../../../components/Empty/EmptyState';
import { LampIcon } from '../../../assets/icons';

const SpaceDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const sectionId = route.params?.spaceId;
  const [isMasterLoading, setIsMasterLoading] = useState(false);
  const [lightingLoading, setLightingLoading] = useState(false);
  const [lightingExperienceOverride, setLightingExperienceOverride] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const sections = useAppSelector(selectRoomSections);
  const loading = useAppSelector(selectRoomLoading);
  const error = useAppSelector(selectRoomError);
  const loadingMap = useAppSelector(selectDeviceLoadingMap);
  const allDevices = useAppSelector(selectAllDevices);
  const experiences = useAppSelector(selectExperiences);

  const sectionExists = sections.some(s => String(s.id) === String(sectionId));

  const headerData = useAppSelector(selectSpaceDetailHeader);
  const lightingCards = useAppSelector(selectLightingCards(sectionId));
  const climateCards = useAppSelector(selectClimateCards(sectionId));
  const fanCards = useAppSelector(selectFanCards(sectionId));
  const curtainCards = useAppSelector(selectCurtainCards(sectionId));

  const supportedCount = lightingCards.length + climateCards.length + fanCards.length +
                         curtainCards.length;

  const getDeviceState = useCallback((deviceId) => {
    const device = allDevices.find(d => d.id === deviceId);
    return device ? { ...device.state } : null;
  }, [allDevices]);

  // ----- Climate handlers (unchanged) -----
  const handleClimateToggle = useCallback((deviceId, value) => {
    if (loadingMap[deviceId]) return;
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { isOn: value } }));
    dispatch(controlDevice({
      deviceId,
      action: value ? 'turn_on' : 'turn_off',
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleClimateIncrease = useCallback((deviceId, currentTarget) => {
    if (loadingMap[deviceId]) return;
    const next = Math.min(30, Math.max(16, (currentTarget ?? 0) + 1));
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { targetTemperature: next } }));
    dispatch(controlDevice({
      deviceId,
      action: 'set_temperature',
      value: next,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleClimateDecrease = useCallback((deviceId, currentTarget) => {
    if (loadingMap[deviceId]) return;
    const next = Math.min(30, Math.max(16, (currentTarget ?? 0) - 1));
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { targetTemperature: next } }));
    dispatch(controlDevice({
      deviceId,
      action: 'set_temperature',
      value: next,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  // ----- Fan handlers (updated) -----
  const handleFanToggle = useCallback((deviceId, value) => {
    if (loadingMap[deviceId]) return;
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { isOn: value } }));
    dispatch(controlDevice({
      deviceId,
      action: value ? 'turn_on' : 'turn_off',
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleFanSpeedChange = useCallback((deviceId, speed) => {
    if (loadingMap[deviceId]) return;
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { speed } }));
    dispatch(controlDevice({
      deviceId,
      action: 'set_speed',
      value: speed,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleFanSleepToggle = useCallback((deviceId, value) => {
    if (loadingMap[deviceId]) return;
    const previousState = getDeviceState(deviceId);
    const action = value ? 'sleep_on' : 'sleep_off';
    dispatch(updateDeviceState({ id: deviceId, state: { sleep: value } }));
    dispatch(controlDevice({
      deviceId,
      action,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleFanTimerChange = useCallback((deviceId, timerValue) => {
    if (loadingMap[deviceId]) return;
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { timer: timerValue } }));
    dispatch(controlDevice({
      deviceId,
      action: 'set_timer',
      value: timerValue,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  // ----- Curtain handlers (unchanged) -----
  const handleCurtainToggle = useCallback((deviceId, currentOpen) => {
    if (loadingMap[deviceId]) return;
    const nextOpen = !currentOpen;
    const nextPosition = nextOpen ? 100 : 0;
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { isOpen: nextOpen, position: nextPosition } }));
    dispatch(controlDevice({
      deviceId,
      action: 'set_position',
      value: nextPosition,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleCurtainPositionCommit = useCallback((deviceId, position) => {
    if (loadingMap[deviceId]) return;
    const clamped = Math.max(0, Math.min(100, position));
    const isOpen = clamped > 0;
    const previousState = getDeviceState(deviceId);
    dispatch(updateDeviceState({ id: deviceId, state: { isOpen, position: clamped } }));
    dispatch(controlDevice({
      deviceId,
      action: 'set_position',
      value: clamped,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, loadingMap, getDeviceState]);

  const handleCurtainIncrease = useCallback((deviceId, currentPosition) => {
    if (loadingMap[deviceId]) return;
    const next = Math.min(100, (currentPosition ?? 0) + 5);
    handleCurtainPositionCommit(deviceId, next);
  }, [handleCurtainPositionCommit, loadingMap]);

  const handleCurtainDecrease = useCallback((deviceId, currentPosition) => {
    if (loadingMap[deviceId]) return;
    const next = Math.max(0, (currentPosition ?? 0) - 5);
    handleCurtainPositionCommit(deviceId, next);
  }, [handleCurtainPositionCommit, loadingMap]);

  // ----- Lighting handlers (one card per section) -----
  const lightingCard = lightingCards[0];

  const captureAllLightsState = useCallback(() => {
    const allLightDevices = allDevices.filter(d => d.category === 'lighting');
    return allLightDevices.map(d => ({
      id: d.id,
      state: { ...d.state }
    }));
  }, [allDevices]);

  const handleLightingToggle = useCallback((value) => {
    if (!lightingCard || lightingLoading) return;
    const action = value ? 'turn_on' : 'turn_off';
    const previousState = captureAllLightsState();
    const newStateUpdates = previousState.map(({ id }) => ({
      id,
      state: { isOn: value }
    }));
    dispatch(updateDevicesState(newStateUpdates));
    setLightingLoading(true);
    dispatch(lightingMasterControl({ action, previousState }))
      .unwrap()
      .then(() => {
        return dispatch(fetchRoomData()).unwrap();
      })
      .catch((err) => {
        Alert.alert('Error', err.msg || 'Failed to control lighting');
      })
      .finally(() => {
        if (mountedRef.current) {
          setLightingLoading(false);
        }
      });
  }, [dispatch, lightingCard, lightingLoading, captureAllLightsState]);

  const handleExecuteExperience = useCallback((experienceId) => {
    if (!lightingCard || lightingLoading) return;
    setLightingLoading(true);
    dispatch(selectExperience(experienceId))
      .unwrap()
      .catch((err) => {
        Alert.alert('Error', err.msg || 'Failed to execute experience');
      })
      .finally(() => {
        if (mountedRef.current) {
          setLightingLoading(false);
        }
      });
  }, [dispatch, lightingCard, lightingLoading]);

  const handleAdjustExperience = useCallback((adjustments) => {
    if (!lightingCard || lightingLoading) return;
    const { brightness, colorTemp } = adjustments;
    const commands = [];
    if (brightness !== undefined && brightness !== null) {
      commands.push({ action: 'set_brightness', value: brightness });
    }
    if (colorTemp !== undefined && colorTemp !== null) {
      commands.push({ action: 'set_color_temperature', value: colorTemp });
    }
    if (commands.length === 0) return;

    // Capture snapshot before any optimistic update
    const previousState = captureAllLightsState();

    // Optimistically set experience to "Custom"
    setLightingExperienceOverride('Custom');

    // Apply optimistic updates for each command
    commands.forEach(({ action, value }) => {
      const updates = previousState.map(({ id }) => {
        let newState = {};
        if (action === 'set_brightness') {
          newState = { brightness: value };
        } else if (action === 'set_color_temperature') {
          newState = { colorTemperature: value };
        }
        return { id, state: newState };
      });
      dispatch(updateDevicesState(updates));
    });

    setLightingLoading(true);

    // Execute commands sequentially with the same snapshot for rollback
    const executeSequentially = async () => {
      for (const cmd of commands) {
        await dispatch(lightingMasterControl({
          action: cmd.action,
          value: cmd.value,
          previousState,
        })).unwrap();
      }
    };

    executeSequentially()
      .then(() => {
        // Set selected experience to Custom
        dispatch(setSelectedExperience('custom'));
        // Refresh room data
        return dispatch(fetchRoomData()).unwrap();
      })
      .then(() => {
        // Clear override after fresh data arrives
        if (mountedRef.current) {
          setLightingExperienceOverride(null);
        }
      })
      .catch((err) => {
        // Rollback is handled by the thunk (it restores the snapshot on failure)
        // Clear override and show error
        if (mountedRef.current) {
          setLightingExperienceOverride(null);
        }
        // Refresh room data to reconcile with backend
        dispatch(fetchRoomData()).catch(() => {});
        Alert.alert('Error', err.msg || 'Adjustment failed');
      })
      .finally(() => {
        if (mountedRef.current) {
          setLightingLoading(false);
        }
      });
  }, [dispatch, lightingCard, lightingLoading, captureAllLightsState]);

  // ----- Master controls (All ON/OFF) - keep existing behavior using individual calls -----
  const handleMasterControl = useCallback(async (action) => {
    if (isMasterLoading) return;
    setIsMasterLoading(true);

    const sectionDevices = allDevices.filter(d => String(d.sectionId) === String(sectionId));
    const controllable = sectionDevices.filter(d => d.category !== 'other');

    if (controllable.length === 0) {
      if (mountedRef.current) {
        setIsMasterLoading(false);
        Alert.alert('Info', 'No controllable devices in this space.');
      }
      return;
    }

    const commands = controllable.map(device => {
      let commandAction, commandValue;
      const isOnAction = action === 'all_on';
      switch (device.category) {
        case 'lighting':
          commandAction = isOnAction ? 'turn_on' : 'turn_off';
          break;
        case 'climate':
          commandAction = isOnAction ? 'turn_on' : 'turn_off';
          break;
        case 'fan':
          commandAction = isOnAction ? 'turn_on' : 'turn_off';
          break;
        case 'curtain':
          commandAction = 'set_position';
          commandValue = isOnAction ? 100 : 0;
          break;
        default:
          return null;
      }
      const previousState = getDeviceState(device.id);
      return { device, commandAction, commandValue, previousState };
    }).filter(cmd => cmd !== null);

    commands.forEach(({ device, commandAction, commandValue }) => {
      let newState;
      if (device.category === 'curtain') {
        const pos = commandValue;
        newState = { isOpen: pos > 0, position: pos };
      } else {
        newState = { isOn: commandAction === 'turn_on' };
      }
      dispatch(updateDeviceState({ id: device.id, state: newState }));
    });

    const results = await Promise.allSettled(
      commands.map(({ device, commandAction, commandValue, previousState }) => {
        return dispatch(controlDevice({
          deviceId: device.id,
          action: commandAction,
          value: commandValue,
          previousState,
        })).unwrap();
      })
    );

    let failureCount = 0;
    results.forEach((result) => {
      if (result.status === 'rejected') {
        failureCount++;
      }
    });

    if (mountedRef.current) {
      setIsMasterLoading(false);
      if (failureCount > 0) {
        const total = commands.length;
        const message = `${failureCount} of ${total} devices failed to ${action === 'all_on' ? 'turn on' : 'turn off'}.`;
        Alert.alert('Partial Failure', message);
      }
    }
  }, [isMasterLoading, allDevices, sectionId, dispatch, getDeviceState]);

  const handleAllOn = useCallback(() => {
    handleMasterControl('all_on');
  }, [handleMasterControl]);

  const handleAllOff = useCallback(() => {
    handleMasterControl('all_off');
  }, [handleMasterControl]);

  const handleBackPress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleNotificationPress = useCallback(() => {
    navigation.navigate('HomeStack', { screen: 'NotificationScreen' });
  }, [navigation]);

  const handleRetry = useCallback(() => {
    dispatch(fetchRoomData());
  }, [dispatch]);

  const bottomPadding = sizes.buttonHeight + spacing.lg + insets.bottom;

  if (loading && !sections.length) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={headerData.title}
          subtitle={headerData.subtitle}
          showBack
          showNotification
          onBackPress={handleBackPress}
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
          showBack
          showNotification
          onBackPress={handleBackPress}
          onNotificationPress={handleNotificationPress}
        />
        <ErrorView error={error} onRetry={handleRetry} />
      </SafeAreaView>
    );
  }

  if (!sectionExists || supportedCount === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={headerData.title}
          subtitle={headerData.subtitle}
          showBack
          showNotification
          onBackPress={handleBackPress}
          onNotificationPress={handleNotificationPress}
        />
        <EmptyState
          title="No Devices Found"
          message="This space does not have any configured smart devices."
          icon={<LampIcon size={48} color={colors.gray400} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title={headerData.title}
        subtitle={headerData.subtitle}
        showBack
        showNotification
        onBackPress={handleBackPress}
        onNotificationPress={handleNotificationPress}
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionButton, isMasterLoading && styles.actionButtonDisabled]}
            onPress={handleAllOn}
            disabled={isMasterLoading}
          >
            <View style={styles.actionContent}>
              <Power size={20} color={isMasterLoading ? colors.gray400 : colors.white} />
              <AppText variant="semiBold" size="md" color={isMasterLoading ? colors.gray400 : colors.white} style={styles.actionText}>
                All ON
              </AppText>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButtonSecondary, isMasterLoading && styles.actionButtonDisabled]}
            onPress={handleAllOff}
            disabled={isMasterLoading}
          >
            <View style={styles.actionContent}>
              <PowerOff size={20} color={isMasterLoading ? colors.gray400 : colors.black} />
              <AppText variant="semiBold" size="md" color={isMasterLoading ? colors.gray400 : colors.black} style={styles.actionText}>
                All OFF
              </AppText>
            </View>
          </TouchableOpacity>
        </View>

        <DeviceSection>
          {lightingCards.map(card => {
            const capabilities = card.capabilities || [];
            return (
              <LightingCard
                key={card.id}
                id={card.id}
                title={card.title}
                currentExperience={card.currentExperience}
                isOn={card.isOn}
                onToggle={handleLightingToggle}
                onExecuteExperience={handleExecuteExperience}
                onAdjustExperience={handleAdjustExperience}
                experiences={experiences}
                initialBrightness={card.brightness}
                initialColorTemp={card.colorTemperature}
                capabilities={capabilities}
                loading={lightingLoading}
                overrideExperience={lightingExperienceOverride}
              />
            );
          })}
          {climateCards.map(card => {
            const device = allDevices.find(d => d.id === card.id);
            const capabilities = device?.capabilities || [];
            const canSetTemperature = capabilities.includes('temperature');
            return (
              <ClimateCard
                key={card.id}
                id={card.id}
                isOn={card.isOn}
                currentTemperature={card.currentTemperature}
                targetTemperature={card.targetTemperature}
                onToggle={(value) => handleClimateToggle(card.id, value)}
                onIncrease={() => handleClimateIncrease(card.id, card.targetTemperature)}
                onDecrease={() => handleClimateDecrease(card.id, card.targetTemperature)}
                loading={!!loadingMap[card.id]}
                canSetTemperature={canSetTemperature}
              />
            );
          })}
          {fanCards.map(card => {
            const device = allDevices.find(d => d.id === card.id);
            const capabilities = device?.capabilities || [];
            const canSetSpeed = capabilities.includes('speed');
            const canSetSleep = capabilities.includes('sleep');
            const canSetTimer = capabilities.includes('timer');
            return (
              <FanCard
                key={card.id}
                isOn={card.isOn}
                speed={card.speed}
                sleep={card.sleep}
                timer={card.timer}
                onToggle={(value) => handleFanToggle(card.id, value)}
                onSpeedChange={(speed) => handleFanSpeedChange(card.id, speed)}
                onSleepToggle={(value) => handleFanSleepToggle(card.id, value)}
                onTimerChange={(value) => handleFanTimerChange(card.id, value)}
                loading={!!loadingMap[card.id]}
                canSetSpeed={canSetSpeed}
                canSetSleep={canSetSleep}
                canSetTimer={canSetTimer}
              />
            );
          })}
          {curtainCards.map(card => {
            const device = allDevices.find(d => d.id === card.id);
            const capabilities = device?.capabilities || [];
            const canPause = capabilities.includes('stop');
            return (
              <CurtainCard
                key={card.id}
                id={card.id}
                isOpen={card.isOpen}
                position={card.position}
                onToggle={() => handleCurtainToggle(card.id, card.isOpen)}
                onIncrease={() => handleCurtainIncrease(card.id, card.position)}
                onDecrease={() => handleCurtainDecrease(card.id, card.position)}
                onPositionCommit={(position) => handleCurtainPositionCommit(card.id, position)}
                loading={!!loadingMap[card.id]}
                canPause={canPause}
              />
            );
          })}
        </DeviceSection>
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
    paddingVertical: spacing.md,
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
    flex: 1,
    backgroundColor: colors.gray200,
    borderRadius: radius.button,
    paddingVertical: spacing.sm,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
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
});

export default SpaceDetailScreen;