import React, { memo } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../Text/AppText';
import IconButton from '../Button/IconButton';
import { ArrowLeftIcon, BellIcon, MoreHorizontalIcon, UserIcon } from '../../assets/icons';
import { colors, spacing, radius, sizes, shadows } from '../../theme';
const ScreenHeader = memo(({
  title,
  subtitle,
  variant = 'default',
  showBack = false,
  showAvatar = false,
  showNotification = false,
  showEdit = false,
  onBackPress,
  onNotificationPress,
  onEditPress,
  avatarUrl,
  notificationCount = 0
}) => {
  const insets = useSafeAreaInsets();
  const isProfile = variant === 'profile';

  // Sizes based on variant
  const avatarSize = isProfile ? 84 : 48;
  const titleSize = isProfile ? 'xl' : 'lg';
  const subtitleSize = isProfile ? 'md' : 'sm';
  const subtitleColor = isProfile ? colors.gray600 : colors.gray500;
  const containerPaddingTop = insets.top + spacing.sm; // safe area + design spacing

  const renderAvatar = () => {
    if (!showAvatar || showBack) return null;
    return <View style={[styles.avatar, {
      width: avatarSize,
      height: avatarSize,
      borderRadius: avatarSize / 2
    }]}>
        {avatarUrl ? <Image source={{
        uri: avatarUrl
      }} style={[styles.avatarImage, {
        width: avatarSize,
        height: avatarSize
      }]} /> : <UserIcon size={avatarSize * 0.6} color={colors.gray500} />}
      </View>;
  };
  const renderRightButtons = () => {
    const buttons = [];
    if (showNotification) {
      buttons.push(<View key="notification" style={styles.buttonWrapper}>
          <IconButton icon={<BellIcon size={sizes.iconMedium} color={colors.black} />} size={40} bgColor={colors.white} onPress={onNotificationPress} style={styles.actionButton} />
          {notificationCount > 0 && <View style={styles.badge}>
              <AppText size="xs" color={colors.white} style={styles.badgeText}>
                {notificationCount > 99 ? '99+' : notificationCount}
              </AppText>
            </View>}
        </View>);
    }
    if (showEdit) {
      buttons.push(<IconButton key="edit" icon={<MoreHorizontalIcon size={sizes.iconMedium} color={colors.black} />} size={40} bgColor={colors.white} onPress={onEditPress} style={styles.actionButton} />);
    }
    if (buttons.length === 0) return null;
    return <View style={[styles.rightContainer, isProfile && styles.rightContainerColumn]}>
        {buttons}
      </View>;
  };
  return <View style={[styles.container, {
    paddingTop: containerPaddingTop
  }]}>
      <View style={styles.leftContainer}>
        {showBack ? <IconButton icon={<ArrowLeftIcon size={sizes.iconLarge} color={colors.black} />} size={40} bgColor={colors.white} onPress={onBackPress} style={styles.backButton} /> : renderAvatar()}
        <View style={styles.textContainer}>
          <AppText variant="bold" size={titleSize} color={colors.black}>
            {title}
          </AppText>
          {subtitle && <AppText size={subtitleSize} color={subtitleColor} style={isProfile ? styles.subtitleProfile : styles.subtitleDefault}>
              {subtitle}
            </AppText>}
        </View>
      </View>

      {renderRightButtons()}
    </View>;
});
ScreenHeader.displayName = 'ScreenHeader';
const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  backButton: {
    marginRight: spacing.sm
  },
  avatar: {
    backgroundColor: colors.gray200,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md
  },
  avatarImage: {
    borderRadius: 9999
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center'
  },
  subtitleDefault: {
    marginTop: spacing.xs
  },
  subtitleProfile: {
    marginTop: spacing.sm
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  rightContainerColumn: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs
  },
  buttonWrapper: {
    position: 'relative'
  },
  actionButton: {
    marginLeft: spacing.sm,
    ...shadows.small
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.red500,
    borderRadius: radius.pill,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 14
  }
});
export default ScreenHeader;
