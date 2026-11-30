import React, { useCallback, useEffect } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import {
  selectHomeHeaderData,
  selectHomeStayData,
  selectHomeExperienceItems,
  selectHomeExperienceData,
  selectHomeClimateCardProps,
  selectHomeFanCardProps,
  selectHomeClimateDevice,
  selectHomeFanDevice,
  selectHomeDeviceCount,
} from '../../../store/selectors/homeSelectors';
import {
  updateDeviceState,
  controlDevice,
  selectDeviceLoadingMap,
  selectAllDevices,
} from '../../../store/slices/deviceSlice';
import { selectExperience, fetchExperiences } from '../../../store/slices/experienceSlice';
import { fetchGuestProfile } from '../../../store/slices/guestSlice';
import { fetchRoomData, selectRoomLoading, selectRoomError } from '../../../store/slices/roomSlice';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import StayCard from '../components/StayCard';
import DigitalKeyCard from '../components/DigitalKeyCard';
import ExperienceSection from '../components/ExperienceSection';
import ClimateCard from '../../spaces/components/ClimateCard';
import FanCard from '../../spaces/components/FanCard';
import Loader from '../../../components/Loader/Loader';
import ErrorView from '../../../components/Error/ErrorView';
import EmptyState from '../../../components/Empty/EmptyState';
import { SparklesIcon, TvIcon, LampIcon, SunIcon } from '../../../assets/icons';

const iconMap = {
  SparklesIcon,
  TvIcon,
  LampIcon,
  SunIcon,
};

const HomeScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const headerData = useAppSelector(selectHomeHeaderData);
  const stayData = useAppSelector(selectHomeStayData);
  const experienceItems = useAppSelector(selectHomeExperienceItems);
  const { selectedExperienceId } = useAppSelector(selectHomeExperienceData);
  const climateProps = useAppSelector(selectHomeClimateCardProps);
  const fanProps = useAppSelector(selectHomeFanCardProps);
  const climateDevice = useAppSelector(selectHomeClimateDevice);
  const fanDevice = useAppSelector(selectHomeFanDevice);
  const totalDevices = useAppSelector(selectHomeDeviceCount);
  const loading = useAppSelector(selectRoomLoading);
  const error = useAppSelector(selectRoomError);
  const loadingMap = useAppSelector(selectDeviceLoadingMap);
  const allDevices = useAppSelector(selectAllDevices);

  const climateLoading = climateDevice ? !!loadingMap[climateDevice.id] : false;
  const fanLoading = fanDevice ? !!loadingMap[fanDevice.id] : false;

  useEffect(() => {
    dispatch(fetchGuestProfile());
    dispatch(fetchExperiences());
  }, [dispatch]);

  const experienceCards = experienceItems.map((item) => {
    const IconComponent = iconMap[item.iconName];
    return {
      id: item.id,
      title: item.title,
      icon: IconComponent ? (
        <IconComponent
          size={sizes.iconXLarge}
          color={item.id === selectedExperienceId ? colors.primary : colors.gray500}
          strokeWidth={item.id === selectedExperienceId ? 2.2 : 1.8}
        />
      ) : null,
      selected: false,
      disabled: item.disabled,
      loading: false,
      onPress: () => {},
    };
  });

  const handleNotificationPress = useCallback(() => {
    navigation.navigate('NotificationScreen');
  }, [navigation]);

  const handleDigitalKeySwipe = useCallback(() => {}, []);

  const handleExperiencePress = useCallback(
    (id) => {
      dispatch(selectExperience(id));
    },
    [dispatch]
  );

  const handleViewAllExperiences = useCallback(() => {
    navigation.navigate('ExperienceListScreen');
  }, [navigation]);

  const getDeviceState = (deviceId) => {
    const device = allDevices.find(d => d.id === deviceId);
    return device ? { ...device.state } : null;
  };

  const handleClimateToggle = useCallback(
    (value) => {
      if (!climateDevice || climateLoading) return;
      const previousState = getDeviceState(climateDevice.id);
      dispatch(updateDeviceState({ id: climateDevice.id, state: { isOn: value } }));
      dispatch(controlDevice({
        deviceId: climateDevice.id,
        action: value ? 'turn_on' : 'turn_off',
        previousState,
      })).unwrap().catch((err) => {
        Alert.alert('Error', err.msg || 'Failed to control device');
      });
    },
    [dispatch, climateDevice, climateLoading, allDevices]
  );

  const handleClimateIncrease = useCallback(() => {
    if (!climateDevice || climateLoading) return;
    const current = climateDevice.state.targetTemperature ?? 0;
    const next = Math.min(30, Math.max(16, current + 1));
    const previousState = getDeviceState(climateDevice.id);
    dispatch(updateDeviceState({ id: climateDevice.id, state: { targetTemperature: next } }));
    dispatch(controlDevice({
      deviceId: climateDevice.id,
      action: 'set_temperature',
      value: next,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, climateDevice, climateLoading, allDevices]);

  const handleClimateDecrease = useCallback(() => {
    if (!climateDevice || climateLoading) return;
    const current = climateDevice.state.targetTemperature ?? 0;
    const next = Math.min(30, Math.max(16, current - 1));
    const previousState = getDeviceState(climateDevice.id);
    dispatch(updateDeviceState({ id: climateDevice.id, state: { targetTemperature: next } }));
    dispatch(controlDevice({
      deviceId: climateDevice.id,
      action: 'set_temperature',
      value: next,
      previousState,
    })).unwrap().catch((err) => {
      Alert.alert('Error', err.msg || 'Failed to control device');
    });
  }, [dispatch, climateDevice, climateLoading, allDevices]);

  const handleFanToggle = useCallback(
    (value) => {
      if (!fanDevice || fanLoading) return;
      const previousState = getDeviceState(fanDevice.id);
      dispatch(updateDeviceState({ id: fanDevice.id, state: { isOn: value } }));
      dispatch(controlDevice({
        deviceId: fanDevice.id,
        action: value ? 'turn_on' : 'turn_off',
        previousState,
      })).unwrap().catch((err) => {
        Alert.alert('Error', err.msg || 'Failed to control device');
      });
    },
    [dispatch, fanDevice, fanLoading, allDevices]
  );

  const handleFanSpeedChange = useCallback(
    (speed) => {
      if (!fanDevice || fanLoading) return;
      const previousState = getDeviceState(fanDevice.id);
      dispatch(updateDeviceState({ id: fanDevice.id, state: { speed } }));
      dispatch(controlDevice({
        deviceId: fanDevice.id,
        action: 'set_speed',
        value: speed,
        previousState,
      })).unwrap().catch((err) => {
        Alert.alert('Error', err.msg || 'Failed to control device');
      });
    },
    [dispatch, fanDevice, fanLoading, allDevices]
  );

  const handleRetry = useCallback(() => {
    dispatch(fetchRoomData());
  }, [dispatch]);

  const bottomPadding = sizes.buttonHeight + spacing.lg + insets.bottom;

  if (loading && !stayData.roomName) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title={`Hello, ${headerData.name}`}
          subtitle="Welcome Back"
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
          title={`Hello, ${headerData.name}`}
          subtitle="Welcome Back"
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title={`Hello, ${headerData.name}`}
        subtitle="Welcome Back"
        showAvatar
        showNotification
        avatarUrl={headerData.avatarUrl}
        notificationCount={headerData.notificationCount}
        onNotificationPress={handleNotificationPress}
      />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <StayCard
          hotelName={stayData.hotelName}
          roomName={stayData.roomName}
          connectionStatus={stayData.connectionStatus}
          checkIn={stayData.checkIn}
          checkOut={stayData.checkOut}
          stayProgress={stayData.stayProgress}
        />
        <DigitalKeyCard status={null} onSwipe={handleDigitalKeySwipe} />
        <ExperienceSection
          title="Experiences"
          experiences={experienceCards}
          selectedExperienceId={selectedExperienceId}
          onExperiencePress={handleExperiencePress}
          onViewAllPress={handleViewAllExperiences}
          variant="grid"
        />

        <View style={styles.cardWrapper}>
          {totalDevices === 0 ? (
            <EmptyState
              title="No Smart Devices"
              message="Your room does not have any controllable devices yet."
              icon={<LampIcon size={48} color={colors.gray400} />}
              style={{ paddingVertical: spacing.xl }}
            />
          ) : (
            <>
              {climateProps && (
                <ClimateCard
                  isOn={climateProps.isOn}
                  currentTemperature={climateProps.currentTemperature}
                  targetTemperature={climateProps.targetTemperature}
                  onToggle={handleClimateToggle}
                  onIncrease={handleClimateIncrease}
                  onDecrease={handleClimateDecrease}
                  loading={climateLoading}
                />
              )}
              {fanProps && (
                <FanCard
                  isOn={fanProps.isOn}
                  speed={fanProps.speed}
                  onToggle={handleFanToggle}
                  onSpeedChange={handleFanSpeedChange}
                  loading={fanLoading}
                />
              )}
            </>
          )}
        </View>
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
  cardWrapper: {
    paddingHorizontal: spacing.base,
  },
});

export default HomeScreen;