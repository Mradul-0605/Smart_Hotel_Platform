import React, { memo } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import AppText from '../../../components/Text/AppText';
import ToggleSwitch from '../../../components/Toggle/ToggleSwitch';
import { colors, spacing, radius, shadows, sizes } from '../../../theme';
const ExperienceCard = memo(({
  id,
  title,
  icon,
  selected,
  disabled = false,
  loading = false,
  onPress,
  style
}) => {
  const handlePress = () => {
    if (!disabled && !loading) {
      onPress(id);
    }
  };
  const handleToggle = () => {
    if (!disabled && !loading) {
      onPress(id);
    }
  };

  // When disabled is false, toggle colors behave normally
  const toggleActiveColor = selected ? colors.primary : colors.gray300;
  const toggleInactiveColor = colors.gray200;
  const titleColor = colors.black;
  return <TouchableOpacity activeOpacity={0.7} onPress={handlePress} disabled={disabled || loading} style={[styles.container, style]}>
      <View style={[styles.card, disabled && styles.disabledCard]}>
        <View style={styles.topRow}>
          <View style={styles.iconWrapper}>
            {loading ? <ActivityIndicator size="small" color={colors.primary} /> : icon}
          </View>
          <ToggleSwitch value={selected} onValueChange={handleToggle} size="small" activeColor={toggleActiveColor} inactiveColor={toggleInactiveColor} disabled={disabled || loading} />
        </View>
        <AppText variant="medium" size="sm" color={titleColor} style={styles.title}>
          {title}
        </AppText>
      </View>
    </TouchableOpacity>;
});
ExperienceCard.displayName = 'ExperienceCard';
const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: spacing.xs
  },
  card: {
    flex: 1,
    height: 90,
    // fixed height to remove empty bottom space
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: spacing.base,
    ...shadows.small,
    justifyContent: 'flex-start'
  },
  disabledCard: {
    backgroundColor: colors.white,
    ...shadows.small,
    opacity: 1
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  iconWrapper: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: sizes.iconXLarge,
    height: sizes.iconXLarge
  },
  title: {
    textAlign: 'left',
    marginTop: spacing.sm
  }
});
export default ExperienceCard;
