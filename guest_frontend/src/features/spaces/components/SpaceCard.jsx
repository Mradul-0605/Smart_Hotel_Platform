import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Cpu } from 'lucide-react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing, sizes } from '../../../theme';
import { DoorIcon, ChevronRightIcon, ThermometerIcon } from '../../../assets/icons';

const SpaceCard = memo(({
  id,
  roomName,
  temperature,
  deviceCount,
  onPress
}) => {
  const handlePress = () => {
    onPress(id);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      accessibilityLabel={`Room ${roomName}`}
      accessibilityRole="button"
      hitSlop={styles.hitSlop}
    >
      <BaseCard elevated padding="base" style={styles.card}>
        <View style={styles.row}>
          <DoorIcon size={sizes.iconLarge} color={colors.gray500} style={styles.roomIcon} />
          <View style={styles.textContainer}>
            <AppText variant="semiBold" size="md" color={colors.black}>
              {roomName}
            </AppText>
            <View style={styles.details}>
              {temperature !== null && temperature !== undefined && (
                <View style={styles.detailItem}>
                  <ThermometerIcon size={sizes.iconSmall} color={colors.gray500} />
                  <AppText size="sm" color={colors.gray500} style={styles.detailText}>
                    {temperature}°
                  </AppText>
                </View>
              )}
              {deviceCount !== undefined && (
                <View style={styles.detailItem}>
                  <Cpu size={sizes.iconSmall} color={colors.gray500} />
                  <AppText size="sm" color={colors.gray500} style={styles.detailText}>
                    {deviceCount} device{deviceCount !== 1 ? 's' : ''}
                  </AppText>
                </View>
              )}
            </View>
          </View>
          <ChevronRightIcon size={sizes.iconMedium} color={colors.gray300} />
        </View>
      </BaseCard>
    </TouchableOpacity>
  );
});

SpaceCard.displayName = 'SpaceCard';

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.sm,
    paddingVertical: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  roomIcon: {
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  details: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  detailText: {
    marginLeft: spacing.xs,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});

export default SpaceCard;