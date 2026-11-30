import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing, radius } from '../../../theme';
import { SettingsIcon, ShieldIcon, BellIcon, ChevronRightIcon } from '../../../assets/icons';
const iconMap = {
  preferences: <SettingsIcon size={20} color={colors.gray700} />,
  security: <ShieldIcon size={20} color={colors.gray700} />,
  support: <BellIcon size={20} color={colors.gray700} />
};
const SettingsCard = memo(({
  items
}) => {
  return <BaseCard elevated padding="base" style={styles.card}>
      {items.map((item, index) => <TouchableOpacity key={item.id} style={[styles.item, index < items.length - 1 && styles.itemBorder]} onPress={item.onPress} accessibilityLabel={item.title}>
          <View style={styles.itemContent}>
            <View style={styles.iconCircle}>{iconMap[item.id]}</View>
            <View style={styles.textContainer}>
              <AppText variant="medium" size="md" color={colors.black}>
                {item.title}
              </AppText>
              {item.subtitle && <AppText size="sm" color={colors.gray500}>
                  {item.subtitle}
                </AppText>}
            </View>
            <ChevronRightIcon size={20} color={colors.gray300} />
          </View>
        </TouchableOpacity>)}
    </BaseCard>;
});
SettingsCard.displayName = 'SettingsCard';
const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.xs
  },
  item: {
    paddingVertical: spacing.md
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.gray200,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md
  },
  textContainer: {
    flex: 1,
    marginRight: spacing.sm
  }
});
export default SettingsCard;
