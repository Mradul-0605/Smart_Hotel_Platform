import React, { useCallback, useMemo } from 'react';
import { SafeAreaView, FlatList, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, sizes } from '../../../theme';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import { selectExperienceListData } from '../../../store/selectors/experienceSelectors';
import { selectExperience } from '../../../store/slices/experienceSlice';
import ScreenHeader from '../../../components/Header/ScreenHeader';
import ExperienceCard from '../../home/components/ExperienceCard';
import { SparklesIcon, TvIcon, LampIcon, SunIcon, MusicIcon, MoonIcon } from '../../../assets/icons';

// Map icon names to actual components
const iconMap = {
  SparklesIcon,
  TvIcon,
  LampIcon,
  SunIcon,
  MusicIcon,
  MoonIcon
};
const ExperienceListScreen = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const experiences = useAppSelector(selectExperienceListData);
  const handleBackPress = useCallback(() => {
    navigation.goBack();
  }, [navigation]);
  const handleNotificationPress = useCallback(() => {
    console.log('Notification pressed');
  }, []);
  const handleExperiencePress = useCallback(id => {
    dispatch(selectExperience(id));
  }, [dispatch]);

  // Build ExperienceCard props from selector data
  const cardItems = useMemo(() => {
    return experiences.map(item => {
      const IconComponent = iconMap[item.iconName];
      return {
        id: item.id,
        title: item.title,
        icon: IconComponent ? <IconComponent size={sizes.iconLarge} color={item.selected ? colors.primary : colors.gray500} strokeWidth={item.selected ? 2.2 : 1.8} /> : null,
        selected: item.selected,
        disabled: item.disabled,
        loading: item.loading,
        onPress: handleExperiencePress
      };
    });
  }, [experiences, handleExperiencePress]);
  const renderItem = useCallback(({
    item
  }) => <ExperienceCard {...item} />, []);
  const keyExtractor = useCallback(item => item.id, []);
  return <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Experiences" subtitle="Choose your mood" showBack showNotification onBackPress={handleBackPress} onNotificationPress={handleNotificationPress} />
      <FlatList data={cardItems} renderItem={renderItem} keyExtractor={keyExtractor} contentContainerStyle={styles.list} numColumns={2} columnWrapperStyle={styles.row} />
    </SafeAreaView>;
};
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  list: {
    padding: spacing.base
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: spacing.md
  }
});
export default ExperienceListScreen;
