import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing } from '../../../theme';

const StayInfoCard = memo(({
  room,
  floor,
  guests,
  checkIn,
  duration,
  checkOut
}) => {
  const items = [
    { label: 'ROOM', value: room },
    { label: 'FLOOR', value: floor },
    { label: 'GUESTS', value: guests },
    { label: 'DURATION', value: duration },
    { label: 'CHECK-IN', value: checkIn?.date ? `${checkIn.date} ${checkIn.time}` : '' },
    { label: 'CHECK-OUT', value: checkOut?.date ? `${checkOut.date} ${checkOut.time}` : '' },
  ];

  return (
    <BaseCard elevated padding="base" style={styles.card}>
      <View style={styles.grid}>
        {items.map((item, index) => {
          const isLastRow = index >= items.length - 2;
          return (
            <View key={item.label} style={[styles.gridItem, !isLastRow && styles.gridItemBorder]}>
              <AppText size="xs" color={colors.gray500} style={styles.label}>
                {item.label}
              </AppText>
              <AppText variant="medium" size="md" color={colors.black} style={styles.value}>
                {item.value || '—'}
              </AppText>
            </View>
          );
        })}
      </View>
    </BaseCard>
  );
});

StayInfoCard.displayName = 'StayInfoCard';

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    paddingVertical: spacing.sm,
  },
  gridItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    marginBottom: spacing.sm,
  },
  label: {
    marginBottom: spacing.xxs,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  value: {
    fontWeight: '500',
  },
});

export default StayInfoCard;