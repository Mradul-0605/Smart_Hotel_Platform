import React, { useState, useRef, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius, shadows, sizes } from '../theme';
import AppText from '../components/Text/AppText';
import { HomeIcon, GridIcon, UserIcon } from '../assets/icons';

const TAB_ICONS = {
  HomeStack: HomeIcon,
  SpacesStack: GridIcon,
  ProfileStack: UserIcon,
};
const TAB_LABELS = {
  HomeStack: 'Home',
  SpacesStack: 'Spaces',
  ProfileStack: 'Profile',
};

const INACTIVE_TAB_WIDTH = 48;
const ACTIVE_TAB_WIDTH = 136;
const BAR_MIN_HEIGHT = 68;

const BottomTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const { routes, index: activeIndex } = state;
  const bottomSafeMargin = insets.bottom + spacing.xs;

  const [tabLayouts, setTabLayouts] = useState([]);
  const [pillLeft] = useState(new Animated.Value(0));
  const [pillWidth] = useState(new Animated.Value(0));
  const [labelOpacity] = useState(new Animated.Value(0));
  const initialLayoutSet = useRef(false);

  // When tab layouts change, update the pill position and label visibility
  useEffect(() => {
    if (tabLayouts.length === routes.length) {
      const layout = tabLayouts[activeIndex];
      if (layout) {
        if (!initialLayoutSet.current) {
          // First layout – set pill position instantly and show label
          pillLeft.setValue(layout.x);
          pillWidth.setValue(layout.width);
          labelOpacity.setValue(1);
          initialLayoutSet.current = true;
        } else {
          // Reset label opacity to 0 (hide label before slide)
          labelOpacity.setValue(0);

          // Animate pill to new position
          Animated.parallel([
            Animated.timing(pillLeft, {
              toValue: layout.x,
              duration: 350,
              useNativeDriver: false,
            }),
            Animated.timing(pillWidth, {
              toValue: layout.width,
              duration: 350,
              useNativeDriver: false,
            }),
          ]).start(() => {
            // After pill slide completes, fade in the label
            Animated.timing(labelOpacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: false,
            }).start();
          });
        }
      }
    }
  }, [activeIndex, tabLayouts, routes.length, pillLeft, pillWidth, labelOpacity]);

  const handleTabLayout = (index) => (event) => {
    const { x, width } = event.nativeEvent.layout;
    setTabLayouts((prev) => {
      const updated = [...prev];
      updated[index] = { x, width };
      return updated;
    });
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={[styles.bar, { marginBottom: bottomSafeMargin }]}>
        {/* Animated Pill */}
        <Animated.View
          style={[
            styles.pill,
            {
              left: pillLeft,
              width: pillWidth,
            },
          ]}
        />
        {routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = index === activeIndex;
          const routeName = route.name;
          const IconComponent = TAB_ICONS[routeName];
          const label = TAB_LABELS[routeName] || options.title || route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={label}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.85}
              style={[
                styles.tab,
                isFocused ? styles.tabActive : styles.tabInactive,
              ]}
              onLayout={handleTabLayout(index)}
            >
              <IconComponent
                size={sizes.iconLarge}
                color={colors.black}
                strokeWidth={1.8}
                style={isFocused ? styles.activeIcon : undefined}
              />
              {isFocused && (
                <Animated.View style={{ opacity: labelOpacity }}>
                  <AppText size="sm" color={colors.black} variant="semiBold" style={styles.label}>
                    {label}
                  </AppText>
                </Animated.View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...shadows.medium,
    alignSelf: 'center',
    minHeight: BAR_MIN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    position: 'relative',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    gap: spacing.xs,
    flexShrink: 0,
    height: sizes.iconXLarge + spacing.xl,
    zIndex: 1,
  },
  tabInactive: {
    width: INACTIVE_TAB_WIDTH,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
  },
  tabActive: {
    width: ACTIVE_TAB_WIDTH,
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.sm,
  },
  activeIcon: {
    marginRight: spacing.sm,
  },
  label: {
    marginTop: 0,
  },
  pill: {
    position: 'absolute',
    top: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    ...shadows.small,
    zIndex: 0,
  },
});

export default BottomTabBar;