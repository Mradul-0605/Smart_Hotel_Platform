import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing, radius, shadows, sizes } from '../../../theme';
import { ChevronRightIcon } from '../../../assets/icons';

const DigitalKeyCard = memo(({ status, onSwipe }) => {
  // status can be 'locked', 'unlocked', or null/undefined (unknown)
  let statusLabel = 'Unavailable';
  let statusColor = colors.gray500;
  let actionLabel = 'Door status not available';
  let isDisabled = true;

  if (status === 'locked') {
    statusLabel = 'Locked';
    statusColor = colors.red500;
    actionLabel = 'Swipe to Unlock';
    isDisabled = false;
  } else if (status === 'unlocked') {
    statusLabel = 'Unlocked';
    statusColor = colors.success;
    actionLabel = 'Swipe to Lock';
    isDisabled = false;
  }

  return (
    <BaseCard elevated padding="base" style={styles.card}>
      <View style={styles.header}>
        <AppText variant="semiBold" size="md" color={colors.black}>
          Digital Key
        </AppText>
        <View style={[styles.badge, { backgroundColor: statusColor }]}>
          <AppText size="xs" color={colors.white}>
            {statusLabel}
          </AppText>
        </View>
      </View>

      <AppText size="sm" color={colors.gray500} style={styles.description}>
        {status ? 'Swipe to lock or use physical card' : 'Door status is currently unavailable'}
      </AppText>

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onSwipe}
        disabled={isDisabled}
        style={styles.swipeArea}
        accessibilityLabel={actionLabel}
      >
        <View style={[styles.swipeTrack, isDisabled && styles.disabledTrack]}>
          <View style={[styles.swipeThumb, isDisabled && styles.disabledThumb]}>
            <ChevronRightIcon size={sizes.iconSmall} color={isDisabled ? colors.gray400 : colors.black} strokeWidth={2.5} />
          </View>
          <AppText variant="medium" size="sm" color={isDisabled ? colors.gray400 : colors.black}>
            {actionLabel}
          </AppText>
        </View>
      </TouchableOpacity>
    </BaseCard>
  );
});

DigitalKeyCard.displayName = 'DigitalKeyCard';

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  description: {
    marginBottom: spacing.sm,
  },
  swipeArea: {
    marginTop: spacing.xs,
  },
swipeTrack: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: colors.gray100,
  borderRadius: radius.pill,
  paddingHorizontal: spacing.sm,
  height: 56,
},
  disabledTrack: {
    backgroundColor: colors.gray200,
  },
  swipeThumb: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  disabledThumb: {
    backgroundColor: colors.gray300,
    ...shadows.none,
  },
});

export default DigitalKeyCard;