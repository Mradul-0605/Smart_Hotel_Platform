import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import ToggleSwitch from '../../../components/Toggle/ToggleSwitch';
import { ThermometerIcon } from '../../../assets/icons';
import { colors, spacing, radius, sizes } from '../../../theme';

const ClimateCard = memo(({
  id,
  isOn,
  currentTemperature,
  targetTemperature,
  onToggle,
  onIncrease,
  onDecrease,
  loading = false,
  canSetTemperature = true,
}) => {
  const displayCurrent = currentTemperature !== null && currentTemperature !== undefined
    ? `${currentTemperature}°`
    : '—';
  const displayTarget = targetTemperature !== null && targetTemperature !== undefined
    ? `${targetTemperature}°`
    : '—';

  return (
    <BaseCard elevated padding="lg" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.iconCircle}>
            <ThermometerIcon size={sizes.iconMedium} color={colors.primary} />
          </View>
          <AppText variant="semiBold" size="md" color={colors.black}>
            Air Conditioner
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

      <View style={styles.temperatureContainer}>
        <AppText variant="bold" size="xxxl" color={colors.black}>
          {displayCurrent}
        </AppText>
        <AppText size="sm" color={colors.gray500} style={styles.currentLabel}>
          Current Temperature
        </AppText>
      </View>

      {canSetTemperature && (
        <View style={styles.controlsPill}>
          <TouchableOpacity
            onPress={onDecrease}
            style={styles.pillButton}
            hitSlop={styles.hitSlop}
            disabled={!isOn || loading}
          >
            <AppText size="xl" color={colors.black}>−</AppText>
          </TouchableOpacity>
          <View style={styles.targetContainer}>
            <AppText size="sm" color={colors.gray500} style={styles.targetLabel}>
              Target
            </AppText>
            <AppText variant="semiBold" size="md" color={colors.black}>
              {displayTarget}
            </AppText>
          </View>
          <TouchableOpacity
            onPress={onIncrease}
            style={styles.pillButton}
            hitSlop={styles.hitSlop}
            disabled={!isOn || loading}
          >
            <AppText size="xl" color={colors.black}>+</AppText>
          </TouchableOpacity>
        </View>
      )}
    </BaseCard>
  );
});

ClimateCard.displayName = 'ClimateCard';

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
  temperatureContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  currentLabel: {
    marginTop: spacing.xs,
  },
  controlsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.gray200,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  pillButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  targetLabel: {
    marginRight: spacing.xxs,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});

export default ClimateCard;