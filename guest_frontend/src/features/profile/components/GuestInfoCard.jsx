import React, { memo } from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import AppText from '../../../components/Text/AppText';
import { colors, spacing, radius, shadows } from '../../../theme';
import { BellIcon, MoreHorizontalIcon } from '../../../assets/icons';
const GuestInfoCard = memo(({
  name,
  username,
  avatarUrl,
  onEditPress,
  onNotificationPress
}) => {
  return <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.avatar}>
          {avatarUrl ? <Image source={{
          uri: avatarUrl
        }} style={styles.avatarImage} /> : <View style={styles.avatarPlaceholder} />}
        </View>
        <View style={styles.textContainer}>
          <AppText variant="bold" size="lg" color={colors.black}>
            {name}
          </AppText>
          {username && <AppText size="sm" color={colors.gray500}>
              {username}
            </AppText>}
        </View>
      </View>
      <View style={styles.right}>
        <TouchableOpacity onPress={onEditPress} hitSlop={styles.hitSlop} accessibilityLabel="Edit profile">
          <View style={styles.iconButton}>
            <MoreHorizontalIcon size={20} color={colors.black} />
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={onNotificationPress} hitSlop={styles.hitSlop} accessibilityLabel="Notifications">
          <View style={styles.iconButton}>
            <BellIcon size={20} color={colors.black} />
          </View>
        </TouchableOpacity>
      </View>
    </View>;
});
GuestInfoCard.displayName = 'GuestInfoCard';
const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.gray200,
    overflow: 'hidden',
    marginRight: spacing.md
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    backgroundColor: colors.gray200
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: radius.pill
  },
  textContainer: {
    justifyContent: 'center'
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    ...shadows.medium
  },
  hitSlop: {
    top: 12,
    bottom: 12,
    left: 12,
    right: 12
  }
});
export default GuestInfoCard;
