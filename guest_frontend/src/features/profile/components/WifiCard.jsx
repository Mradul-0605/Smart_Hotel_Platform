import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing, radius } from '../../../theme';
import { WifiIcon, CopyIcon } from '../../../assets/icons';
const WifiCard = memo(({
  networkName,
  password,
  onCopyPress
}) => {
  return <BaseCard elevated padding="base" style={styles.card}>
      <View style={styles.row}>
        <View style={styles.iconCircle}>
          <WifiIcon size={24} color={colors.gray700} />
        </View>
        <View style={styles.content}>
          <View>
            <AppText size="xs" color={colors.gray500} style={styles.label}>
              WIFI NETWORK
            </AppText>
            <AppText variant="medium" size="md" color={colors.black}>
              {networkName}
            </AppText>
          </View>
          <View style={styles.passwordRow}>
            <View style={styles.passwordContainer}>
              <AppText size="xs" color={colors.gray500} style={styles.label}>
                Password
              </AppText>
              <AppText variant="medium" size="md" color={colors.black}>
                {password}
              </AppText>
            </View>
            <TouchableOpacity onPress={onCopyPress} hitSlop={styles.hitSlop} accessibilityLabel="Copy password">
              <View style={styles.copyButton}>
                <CopyIcon size={20} color={colors.gray700} />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </BaseCard>;
});
WifiCard.displayName = 'WifiCard';
const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.xs
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md
  },
  content: {
    flex: 1
  },
  label: {
    marginBottom: spacing.xxs
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm
  },
  passwordContainer: {
    flex: 1
  },
  copyButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.gray200,
    justifyContent: 'center',
    alignItems: 'center'
  },
  hitSlop: {
    top: 12,
    bottom: 12,
    left: 12,
    right: 12
  }
});
export default WifiCard;
