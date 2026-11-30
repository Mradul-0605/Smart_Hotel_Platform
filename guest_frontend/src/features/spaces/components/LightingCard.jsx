import React, { memo, useState, useCallback, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Modal, FlatList } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import ToggleSwitch from '../../../components/Toggle/ToggleSwitch';
import Slider from '../../../components/Slider/Slider';
import { LampIcon } from '../../../assets/icons';
import { colors, spacing, radius, sizes } from '../../../theme';

const LightingCard = memo(({
  id,
  title,
  currentExperience,
  isOn,
  onToggle,
  onExecuteExperience,
  onAdjustExperience,
  experiences = [],
  initialBrightness,
  initialColorTemp,
  capabilities = [],
  loading = false,
  overrideExperience = null,
}) => {
  const [showExperiencePicker, setShowExperiencePicker] = useState(false);
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [localBrightness, setLocalBrightness] = useState(initialBrightness ?? 0);
  const [localColorTemp, setLocalColorTemp] = useState(initialColorTemp ?? 4000);
  const [hasTouchedBrightness, setHasTouchedBrightness] = useState(false);
  const [hasTouchedColorTemp, setHasTouchedColorTemp] = useState(false);
  const modalOpenRef = useRef(false);

  // Sync when props change, only if modal not open and user hasn't touched
  useEffect(() => {
    if (!modalOpenRef.current && !hasTouchedBrightness) {
      if (initialBrightness !== null && initialBrightness !== undefined) {
        setLocalBrightness(initialBrightness);
      } else {
        setLocalBrightness(0);
      }
    }
  }, [initialBrightness, hasTouchedBrightness]);

  useEffect(() => {
    if (!modalOpenRef.current && !hasTouchedColorTemp) {
      if (initialColorTemp !== null && initialColorTemp !== undefined) {
        setLocalColorTemp(initialColorTemp);
      } else {
        setLocalColorTemp(4000);
      }
    }
  }, [initialColorTemp, hasTouchedColorTemp]);

  const hasExperiences = experiences.length > 0;
  const effectiveExperience = overrideExperience !== null ? overrideExperience : currentExperience;
  const displayExperience = hasExperiences
    ? (effectiveExperience || '—')
    : 'Custom';

  const hasBrightness = capabilities.includes('brightness');
  const hasColorTemp = capabilities.includes('color_temperature');

  const getBrightnessDisplay = () => {
    if (initialBrightness === null || initialBrightness === undefined) {
      if (hasTouchedBrightness) {
        return `${localBrightness}%`;
      }
      return '—';
    }
    return `${localBrightness}%`;
  };

  const getColorTempDisplay = () => {
    if (initialColorTemp === null || initialColorTemp === undefined) {
      if (hasTouchedColorTemp) {
        return `${localColorTemp}K`;
      }
      return '—';
    }
    return `${localColorTemp}K`;
  };

  const handleChangeExperience = useCallback(() => {
    if (hasExperiences && !loading) {
      setShowExperiencePicker(true);
    }
  }, [hasExperiences, loading]);

  const handleAdjustExperience = useCallback(() => {
    if (!loading && isOn) {
      setLocalBrightness(initialBrightness ?? 0);
      setLocalColorTemp(initialColorTemp ?? 4000);
      setHasTouchedBrightness(false);
      setHasTouchedColorTemp(false);
      modalOpenRef.current = true;
      setShowAdjustment(true);
    }
  }, [loading, isOn, initialBrightness, initialColorTemp]);

  const handleSelectExperience = useCallback((expId) => {
    if (onExecuteExperience) {
      onExecuteExperience(expId);
    }
    setShowExperiencePicker(false);
  }, [onExecuteExperience]);

  const handleBrightnessComplete = useCallback((value) => {
    if (onAdjustExperience) {
      onAdjustExperience({ brightness: value });
    }
  }, [onAdjustExperience]);

  const handleColorTempComplete = useCallback((value) => {
    if (onAdjustExperience) {
      onAdjustExperience({ colorTemp: value });
    }
  }, [onAdjustExperience]);

  const handleModalClose = useCallback(() => {
    modalOpenRef.current = false;
    setShowAdjustment(false);
  }, []);

  return (
    <BaseCard elevated padding="lg" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.iconCircle}>
            <LampIcon size={sizes.iconMedium} color={colors.primary} />
          </View>
          <AppText variant="semiBold" size="md" color={colors.black}>
            {title}
          </AppText>
        </View>
        <View style={styles.toggleWrapper}>
          <ToggleSwitch
            value={isOn}
            onValueChange={onToggle}
            size="small"
            disabled={loading}
          />
          {loading && <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />}
        </View>
      </View>
<View style={styles.experienceInfo}>
  <AppText size="s" color={colors.gray500}>
    Current Experience:
  </AppText>

  <AppText variant="medium" size="md" color={colors.black} style={styles.experience}>
    {displayExperience}
  </AppText>
</View>
      <View style={styles.actions}>
        {hasExperiences && (
          <TouchableOpacity
            style={[styles.actionButton, styles.changeButton, loading && styles.disabledButton]}
            onPress={handleChangeExperience}
            disabled={loading}
            hitSlop={styles.hitSlop}
            accessibilityLabel="Change Experience"
          >
            <AppText size="sm" color={loading ? colors.gray400 : colors.white}>
              Change Experience
            </AppText>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.adjustButton,
            (loading || !isOn) && styles.disabledButton
          ]}
          onPress={handleAdjustExperience}
          disabled={loading || !isOn}
          hitSlop={styles.hitSlop}
          accessibilityLabel="Adjust Experience"
        >
          <AppText size="sm" color={(loading || !isOn) ? colors.gray400 : colors.black}>
            Adjust Experience
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Experience Picker Modal */}
      <Modal
        visible={showExperiencePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExperiencePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <AppText variant="semiBold" size="lg" color={colors.black} style={styles.modalTitle}>
              Choose Experience
            </AppText>
            <FlatList
              data={experiences}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => handleSelectExperience(item.id)}
                >
                  <AppText size="md" color={colors.black}>{item.title}</AppText>
                  {item.title === effectiveExperience && (
                    <View style={styles.selectedIndicator} />
                  )}
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <AppText size="md" color={colors.gray500} style={styles.emptyText}>
                  No experiences available.
                </AppText>
              }
            />
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={() => setShowExperiencePicker(false)}
            >
              <AppText size="md" color={colors.white}>Cancel</AppText>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Adjustment Modal */}
      <Modal
        visible={showAdjustment}
        transparent
        animationType="slide"
        onRequestClose={handleModalClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <AppText variant="semiBold" size="lg" color={colors.black} style={styles.modalTitle}>
              Adjust Lighting
            </AppText>

            {hasBrightness && (
              <View style={styles.sliderContainer}>
                <View style={styles.sliderLabelRow}>
                  <AppText size="sm" color={colors.gray500}>Brightness</AppText>
                  <AppText size="sm" color={colors.black}>{getBrightnessDisplay()}</AppText>
                </View>
                <Slider
                  value={localBrightness}
                  onValueChange={(v) => {
                    setLocalBrightness(v);
                    setHasTouchedBrightness(true);
                  }}
                  onSlidingComplete={handleBrightnessComplete}
                  minimumValue={0}
                  maximumValue={100}
                  step={1}
                />
              </View>
            )}

            {hasColorTemp && (
              <View style={styles.sliderContainer}>
                <View style={styles.sliderLabelRow}>
                  <AppText size="sm" color={colors.gray500}>Color Temperature</AppText>
                  <AppText size="sm" color={colors.black}>{getColorTempDisplay()}</AppText>
                </View>
                <Slider
                  value={localColorTemp}
                  onValueChange={(v) => {
                    setLocalColorTemp(v);
                    setHasTouchedColorTemp(true);
                  }}
                  onSlidingComplete={handleColorTempComplete}
                  minimumValue={2000}
                  maximumValue={6500}
                  step={100}
                />
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.cancelButton]}
                onPress={handleModalClose}
              >
                <AppText size="md" color={colors.white}>Cancel</AppText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </BaseCard>
  );
});

LightingCard.displayName = 'LightingCard';

const styles = StyleSheet.create({
  card: {
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  toggleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginLeft: spacing.xs,
  },
experienceInfo: {
  flexDirection: 'row',
  alignItems: 'baseline',
  marginBottom: spacing.lg,
},

experience: {
  marginLeft: spacing.xs,
  textAlign: 'left',
},
  actions: {
    flexDirection: 'column',
    gap: spacing.sm,
  },
  actionButton: {
  width: '100%',
  paddingVertical: spacing.sm,
  paddingHorizontal: spacing.md,
  borderRadius: radius.pill,
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 44,
},
  changeButton: {
    backgroundColor: colors.primary,
  },
  adjustButton: {
    backgroundColor: colors.gray200,
  },
  disabledButton: {
    opacity: 0.5,
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: spacing.lg,
    width: '80%',
    maxHeight: '80%',
  },
  modalTitle: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  modalItem: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  sliderContainer: {
    marginBottom: spacing.md,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.md,
  },
  cancelButton: {
    backgroundColor: colors.gray500,
    marginRight: spacing.sm,
  },
  applyButton: {
    backgroundColor: colors.primary,
    marginLeft: spacing.sm,
  },
});

export default LightingCard;