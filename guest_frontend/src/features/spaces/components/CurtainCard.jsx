import React, { memo, useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import ToggleSwitch from '../../../components/Toggle/ToggleSwitch';
import Slider from '../../../components/Slider/Slider';
import { CurtainsIcon, ChevronDownIcon } from '../../../assets/icons';
import { colors, spacing, radius, sizes } from '../../../theme';

const CurtainCard = memo(({
  id,
  isOpen,
  position,
  onToggle,
  onIncrease,
  onDecrease,
  onPositionCommit,
  loading = false,
  canPause = true,
}) => {
  const [sliderValue, setSliderValue] = useState(position ?? 0);
  const [isDragging, setIsDragging] = useState(false);
  const positionRef = useRef(position ?? 0);

  useEffect(() => {
    if (!isDragging) {
      const newVal = position ?? 0;
      setSliderValue(newVal);
      positionRef.current = newVal;
    }
  }, [position, isDragging]);

  const displayPosition = position !== null && position !== undefined ? `${position}%` : '—';

  const handleValueChange = (value) => {
    setSliderValue(value);
    positionRef.current = value;
  };

  const handleSlidingComplete = (value) => {
    setIsDragging(false);
    const finalPosition = Math.max(0, Math.min(100, value));
    if (onPositionCommit) {
      onPositionCommit(finalPosition);
    }
  };

  const handleToggle = () => {
    if (!loading) {
      onToggle();
    }
  };

  const handleIncrease = () => {
    if (!loading && onIncrease) {
      onIncrease();
    }
  };

  const handleDecrease = () => {
    if (!loading && onDecrease) {
      onDecrease();
    }
  };

  return (
    <BaseCard elevated padding="lg" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.iconCircle}>
            <CurtainsIcon size={sizes.iconMedium} color={colors.primary} />
          </View>
          <AppText variant="semiBold" size="md" color={colors.black}>
            Curtains
          </AppText>
        </View>
        <View style={styles.toggleWrapper}>
          <ToggleSwitch
            value={isOpen}
            onValueChange={handleToggle}
            size="small"
            disabled={loading}
          />
          {loading && <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />}
        </View>
      </View>

      <View style={styles.dropdown}>
        <AppText size="sm" color={colors.black}>Blackout Curtain</AppText>
        <ChevronDownIcon size={sizes.iconSmall} color={colors.gray500} />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.pill, styles.pillOpen]}
          onPress={handleIncrease}
          disabled={loading}
        >
          <AppText size="sm" color={colors.white}>Open</AppText>
        </TouchableOpacity>
        {canPause && (
          <TouchableOpacity
            style={[styles.pill, styles.pillPause]}
            onPress={() => {}}
            disabled={loading}
          >
            <AppText size="sm" color={colors.black}>Pause</AppText>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.pill, styles.pillClose]}
          onPress={handleDecrease}
          disabled={loading}
        >
          <AppText size="sm" color={colors.white}>Close</AppText>
        </TouchableOpacity>
      </View>

      <View style={styles.sliderContainer}>
        <View style={styles.sliderLabelRow}>
          <AppText size="sm" color={colors.gray500}>Position</AppText>
          <AppText size="sm" color={colors.black}>{displayPosition}</AppText>
        </View>
        <Slider
          value={sliderValue}
          onValueChange={handleValueChange}
          onSlidingComplete={handleSlidingComplete}
          onSlidingStart={() => setIsDragging(true)}
          minimumValue={0}
          maximumValue={100}
          step={1}
          disabled={loading}
        />
      </View>
    </BaseCard>
  );
});

CurtainCard.displayName = 'CurtainCard';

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
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.gray200,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  pill: {
    flex: 1,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
    minHeight: 44,
  },
  pillOpen: {
    backgroundColor: colors.primary,
  },
  pillPause: {
    backgroundColor: colors.gray200,
  },
  pillClose: {
    backgroundColor: colors.red500,
  },
  sliderContainer: {
    marginTop: spacing.xs,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
});

export default CurtainCard;