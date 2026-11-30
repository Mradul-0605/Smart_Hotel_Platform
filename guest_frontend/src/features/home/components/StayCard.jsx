import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing, radius } from '../../../theme';

const StayCard = memo(({
  hotelName,
  roomName,
  connectionStatus,
  checkIn,
  checkOut,
  stayProgress
}) => {
  const statusMap = {
    online: {
      label: 'Connected',
      color: colors.success
    },
    offline: {
      label: 'Offline',
      color: colors.red500
    },
    unknown: {
      label: 'Unknown',
      color: colors.gray500
    }
  };
  const {
    label,
    color
  } = statusMap[connectionStatus] || statusMap.unknown;

  const checkInDate = checkIn?.date || '';
  const checkInTime = checkIn?.time || '';
  const checkOutDate = checkOut?.date || '';
  const checkOutTime = checkOut?.time || '';

  return (
    <BaseCard elevated padding="base" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          {hotelName ? (
            <AppText size="md" color={colors.gray400} style={styles.hotelName}>
              {hotelName}
            </AppText>
          ) : null}
          <AppText variant="bold" size="lg" color={colors.black}>
            {roomName}
          </AppText>
        </View>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <AppText size="xs" color={colors.white}>
            {label}
          </AppText>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.min(stayProgress * 100, 100)}%` }]} />
        </View>
      </View>

      <View style={styles.dates}>
        <View style={styles.dateItem}>
          <AppText size="xs" color={colors.gray400} style={styles.dateLabel}>
            CHECK-IN
          </AppText>
          <AppText variant="medium" size="md" color={colors.black}>
            {checkInDate}
          </AppText>
          <AppText size="sm" color={colors.gray500}>
            {checkInTime}
          </AppText>
        </View>
        <View style={styles.dateItem}>
          <AppText size="xs" color={colors.gray400} style={styles.dateLabel}>
            CHECK-OUT
          </AppText>
          <AppText variant="medium" size="md" color={colors.black}>
            {checkOutDate}
          </AppText>
          <AppText size="sm" color={colors.gray500}>
            {checkOutTime}
          </AppText>
        </View>
      </View>
    </BaseCard>
  );
});

StayCard.displayName = 'StayCard';

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  titleGroup: {
    flex: 1,
    marginRight: spacing.sm,
  },
  hotelName: {
    marginBottom: spacing.xxs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  progressContainer: {
    marginBottom: spacing.sm,
  },
  progressTrack: {
    height: spacing.xs,
    backgroundColor: colors.gray200,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
  },
  dates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateItem: {
    flex: 1,
  },
  dateLabel: {
    marginBottom: spacing.xs,
  },
});

export default StayCard;