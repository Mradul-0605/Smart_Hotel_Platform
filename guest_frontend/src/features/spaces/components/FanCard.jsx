import React, { memo, useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import ToggleSwitch from '../../../components/Toggle/ToggleSwitch';
import Slider from '../../../components/Slider/Slider';
import SegmentedControl from '../../../components/SegmentedControl/SegmentedControl';
import { FanIcon } from '../../../assets/icons';
import { colors, spacing, radius, sizes } from '../../../theme';

const FanCard = memo(({
  isOn,
  speed,
  sleep,
  timer,
  onToggle,
  onSpeedChange,
  onSleepToggle,
  onTimerChange,
  loading = false,
  canSetSpeed = true,
  canSetSleep = true,
  canSetTimer = true,
}) => {
  const timerOptions = [
    { label: 'Off', value: 0 },
    { label: '1h', value: 1 },
    { label: '2h', value: 2 },
    { label: '3h', value: 3 },
    { label: '6h', value: 4 },
  ];

  const selectedTimer = timer !== undefined && timer !== null ? timer : 0;

  // Local speed state for immediate UI updates while dragging
  const [localSpeed, setLocalSpeed] = useState(speed ?? 0);

  // Sync local speed when prop changes (e.g., from Redux)
  useEffect(() => {
    setLocalSpeed(speed ?? 0);
  }, [speed]);

  const handleSpeedChange = useCallback((value) => {
    // Update local UI immediately
    setLocalSpeed(value);
  }, []);

  const handleSpeedComplete = useCallback((value) => {
    // Send command only when dragging ends
    if (onSpeedChange && isOn) {
      onSpeedChange(value);
    }
  }, [onSpeedChange, isOn]);

  // Show localSpeed while interacting, otherwise fallback to prop
  const displaySpeed = (isOn && localSpeed !== null && localSpeed !== undefined) ? localSpeed : '—';

  return (
    <BaseCard elevated padding="lg" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.iconCircle}>
            <FanIcon size={sizes.iconMedium} color={colors.primary} />
          </View>
          <AppText variant="semiBold" size="md" color={colors.black}>
            Fan Controls
          </AppText>
        </View>
        <View style={styles.toggleWrapper}>
          <ToggleSwitch
            value={isOn}
            onValueChange={onToggle}
            size="small"
            disabled={loading}
          />
          {loading && <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />}
        </View>
      </View>

      {canSetSpeed && (
        <View style={styles.controlWrapper}>
          <View style={styles.sliderLabelRow}>
            <AppText size="sm" color={colors.gray500}>Speed</AppText>
            <AppText size="sm" color={colors.black}>{displaySpeed}</AppText>
          </View>
          <Slider
            value={isOn ? (localSpeed > 0 ? localSpeed : 1) : 0}
            onValueChange={handleSpeedChange}
            onSlidingComplete={handleSpeedComplete}
            minimumValue={isOn ? 1 : 0}
            maximumValue={6}
            step={1}
            disabled={!isOn || loading}
          />
        </View>
      )}

      {canSetSleep && (
        <View style={styles.controlWrapper}>
          <View style={styles.sleepRow}>
            <AppText size="sm" color={colors.gray500}>Sleep Mode</AppText>
            <ToggleSwitch
              value={sleep || false}
              onValueChange={onSleepToggle}
              size="small"
              disabled={!isOn || loading}
            />
          </View>
        </View>
      )}

      {canSetTimer && (
        <View style={styles.controlWrapper}>
          <AppText size="sm" color={colors.gray500} style={styles.timerLabel}>Timer</AppText>
          <SegmentedControl
            items={timerOptions}
            selectedValue={selectedTimer}
            onChange={value => onTimerChange(value)}
            disabled={!isOn || loading}
            style={styles.segmentedControl}
          />
        </View>
      )}
    </BaseCard>
  );
});

FanCard.displayName = 'FanCard';

const styles = StyleSheet.create({
  card: {
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  toggleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginLeft: spacing.xs,
  },
  controlWrapper: {
    marginTop: spacing.sm,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  sleepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerLabel: {
    marginBottom: spacing.xs,
  },
  segmentedControl: {
    height: 40,
    padding: spacing.xs,
    backgroundColor: colors.gray200,
    borderRadius: radius.pill,
    flex: 1,
    marginHorizontal: 0,
  },
});

export default FanCard;