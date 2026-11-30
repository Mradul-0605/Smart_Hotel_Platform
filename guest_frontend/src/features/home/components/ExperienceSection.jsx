import React, { memo, useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import AppText from '../../../components/Text/AppText';
import ExperienceCard from './ExperienceCard';
import { colors, spacing } from '../../../theme';

const ExperienceSection = memo(({
  title,
  experiences = [],
  selectedExperienceId,
  onExperiencePress,
  onViewAllPress,
  variant = 'horizontal'
}) => {
  const isGrid = variant === 'grid';

  const safeExperiences = Array.isArray(experiences) ? experiences : [];

  const displayItems = useMemo(() => {
    if (!isGrid) return safeExperiences;

    const customIndex = safeExperiences.findIndex(exp => exp.id === 'custom');
    const hasCustom = customIndex !== -1;

    if (hasCustom) {
      const withoutCustom = safeExperiences.filter((_, idx) => idx !== customIndex);
      const firstThree = withoutCustom.slice(0, 3);
      return [...firstThree, safeExperiences[customIndex]];
    }

    return safeExperiences.slice(0, 4);
  }, [safeExperiences, isGrid]);

  const renderItem = ({ item }) => (
    <ExperienceCard
      {...item}
      selected={item.selected} // ✅ use selector's computed selected value
      onPress={onExperiencePress}
      style={isGrid ? styles.gridItem : undefined}
    />
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="semiBold" size="lg" color={colors.black}>{title}</AppText>
        <TouchableOpacity onPress={onViewAllPress} hitSlop={styles.hitSlop}>
          <AppText variant="medium" size="sm" color={colors.primary}>View All</AppText>
        </TouchableOpacity>
      </View>

      {isGrid ? (
        <FlatList
          data={displayItems}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          numColumns={2}
          scrollEnabled={false}
          contentContainerStyle={styles.gridList}
          columnWrapperStyle={styles.gridRow}
        />
      ) : (
        <FlatList
          horizontal
          data={displayItems}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        />
      )}
    </View>
  );
});

ExperienceSection.displayName = 'ExperienceSection';

const styles = StyleSheet.create({
  section: {
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    marginBottom: spacing.md,
  },
  horizontalList: {
    paddingHorizontal: spacing.base,
  },
  gridList: {
    paddingHorizontal: spacing.base,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  gridItem: {
    flex: 1,
    marginHorizontal: spacing.sm,
    marginLeft: 0,
    marginRight: 0,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});

export default ExperienceSection;