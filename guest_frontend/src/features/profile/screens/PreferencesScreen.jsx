import React, { useCallback } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import { selectPreferencesData } from '../../../store/selectors/preferencesSelectors';
import { toggleNotifications, toggleAccessibility } from '../../../store/slices/preferencesSlice';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import ToggleSwitch from '../../../components/Toggle/ToggleSwitch';
import { BellIcon, SettingsIcon, ShieldIcon, ChevronRightIcon } from '../../../assets/icons';
const PreferencesScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const {
    notificationsEnabled,
    accessibilityEnabled,
    selectedLanguage
  } = useAppSelector(selectPreferencesData);
  const handleBackPress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);
  const handleToggleNotifications = useCallback(_value => {
    dispatch(toggleNotifications());
  }, [dispatch]);
  const handleToggleAccessibility = useCallback(_value => {
    dispatch(toggleAccessibility());
  }, [dispatch]);
  const bottomPadding = sizes.buttonHeight + spacing.lg + insets.bottom;
  return <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Preferences" showBack onBackPress={handleBackPress} />
      <ScrollView contentContainerStyle={[styles.scrollContent, {
      paddingBottom: bottomPadding
    }]} showsVerticalScrollIndicator={false}>
        <BaseCard elevated padding="base" style={styles.card}>
          <View style={styles.item}>
            <View style={styles.itemContent}>
              <View style={styles.iconCircle}>
                <BellIcon size={20} color={colors.gray700} />
              </View>
              <View style={styles.textContainer}>
                <AppText variant="medium" size="md" color={colors.black}>
                  Notifications
                </AppText>
                <AppText size="sm" color={colors.gray500}>
                  Enable push notifications
                </AppText>
              </View>
              <ToggleSwitch value={notificationsEnabled} onValueChange={handleToggleNotifications} size="small" />
            </View>
          </View>
        </BaseCard>

        <BaseCard elevated padding="base" style={styles.card}>
          <View style={styles.item}>
            <View style={styles.itemContent}>
              <View style={styles.iconCircle}>
                <SettingsIcon size={20} color={colors.gray700} />
              </View>
              <View style={styles.textContainer}>
                <AppText variant="medium" size="md" color={colors.black}>
                  Language
                </AppText>
                <AppText size="sm" color={colors.gray500}>
                  {selectedLanguage}
                </AppText>
              </View>
              <ChevronRightIcon size={20} color={colors.gray300} />
            </View>
          </View>
        </BaseCard>

        <BaseCard elevated padding="base" style={styles.card}>
          <View style={styles.item}>
            <View style={styles.itemContent}>
              <View style={styles.iconCircle}>
                <ShieldIcon size={20} color={colors.gray700} />
              </View>
              <View style={styles.textContainer}>
                <AppText variant="medium" size="md" color={colors.black}>
                  Accessibility
                </AppText>
                <AppText size="sm" color={colors.gray500}>
                  Enable accessibility features
                </AppText>
              </View>
              <ToggleSwitch value={accessibilityEnabled} onValueChange={handleToggleAccessibility} size="small" />
            </View>
          </View>
        </BaseCard>
      </ScrollView>
    </SafeAreaView>;
};
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  scrollContent: {
    paddingTop: spacing.sm
  },
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.xs
  },
  item: {
    paddingVertical: spacing.sm
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
export default PreferencesScreen;
