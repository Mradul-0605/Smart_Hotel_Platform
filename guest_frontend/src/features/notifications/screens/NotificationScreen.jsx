import React, { useCallback } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import {
  selectNotifications,
  selectUnreadCount,
  markNotificationAsRead,
} from '../../../store/slices/notificationSlice';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import EmptyState from '../../../components/Empty/EmptyState';
import { BellIcon, CheckIcon } from '../../../assets/icons';

const getTypeColor = (type) => {
  switch (type) {
    case 'reception': return colors.primary;
    case 'housekeeping': return colors.success;
    case 'maintenance': return colors.red500;
    default: return colors.gray500;
  }
};

const getTypeLabel = (type) => {
  switch (type) {
    case 'reception': return 'Reception';
    case 'housekeeping': return 'Housekeeping';
    case 'maintenance': return 'Maintenance';
    default: return type;
  }
};

const NotificationScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const notifications = useAppSelector(selectNotifications);
  const unreadCount = useAppSelector(selectUnreadCount);

  const handleBackPress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleMarkRead = useCallback((id) => {
    dispatch(markNotificationAsRead(id));
  }, [dispatch]);

  const bottomPadding = sizes.buttonHeight + spacing.lg + insets.bottom;

  if (notifications.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader
          title="Notifications"
          showBack
          onBackPress={handleBackPress}
        />
        <EmptyState
          title="No Notifications"
          message="You haven't sent any notifications yet."
          icon={<BellIcon size={48} color={colors.gray400} />}
          style={{ paddingBottom: bottomPadding }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="Notifications"
        showBack
        onBackPress={handleBackPress}
      />
      <View style={styles.header}>
        <AppText size="sm" color={colors.gray500}>
          {unreadCount > 0 ? `${unreadCount} unread` : 'All read'}
        </AppText>
      </View>
      <ScrollView
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {notifications.map((item) => {
          const typeColor = getTypeColor(item.type);
          const isRead = item.isRead || false;
          return (
            <BaseCard key={item.id} elevated style={[styles.card, isRead && styles.readCard]}>
              <View style={styles.row}>
                <View style={[styles.typeBadge, { backgroundColor: typeColor }]}>
                  <AppText size="xs" color={colors.white} style={styles.typeText}>
                    {getTypeLabel(item.type)}
                  </AppText>
                </View>
                <TouchableOpacity
                  onPress={() => handleMarkRead(item.id)}
                  style={styles.readToggle}
                  disabled={isRead}
                >
                  {isRead ? (
                    <CheckIcon size={16} color={colors.success} />
                  ) : (
                    <View style={styles.unreadDot} />
                  )}
                </TouchableOpacity>
              </View>
              <AppText size="md" color={colors.black} style={styles.message}>
                {item.message}
              </AppText>
              <AppText size="xs" color={colors.gray400} style={styles.time}>
                {new Date(item.time).toLocaleString()}
              </AppText>
            </BaseCard>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  listContent: {
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  card: {
    marginBottom: spacing.sm,
  },
  readCard: {
    opacity: 0.7,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  typeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
  },
  typeText: {
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  readToggle: {
    padding: spacing.xs,
  },
  unreadDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  message: {
    marginVertical: spacing.xs,
  },
  time: {
    marginTop: spacing.xs,
  },
});

export default NotificationScreen;