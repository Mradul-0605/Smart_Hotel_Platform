import { createSelector } from '@reduxjs/toolkit';
import { selectExperiences, selectSelectedExperienceId } from '../slices/experienceSlice';

export const selectAllExperiencesWithCustom = createSelector(
  [selectExperiences, selectSelectedExperienceId],
  (experiences, selectedId) => {
    // Map backend experiences
    const mapped = experiences.map(exp => ({
      id: exp.id,
      title: exp.title,
      iconName: exp.icon || 'SparklesIcon',
      selected: exp.id === selectedId,
      disabled: exp.disabled || false,
      loading: false,
    }));

    // Check if Custom already exists (by id or title)
    const hasCustom = mapped.some(exp => exp.id === 'custom' || exp.title === 'Custom');
    const customItem = {
      id: 'custom',
      title: 'Custom',
      iconName: 'SparklesIcon',
      selected: (experiences.length === 0) || selectedId === 'custom',
      disabled: false,
      loading: false,
    };

    if (!hasCustom) {
      mapped.push(customItem); // Custom last
    } else {
      // Ensure Custom is last and has correct selected state
      const index = mapped.findIndex(exp => exp.id === 'custom' || exp.title === 'Custom');
      if (index !== -1) {
        const existing = mapped[index];
        mapped.splice(index, 1);
        mapped.push({
          ...existing,
          selected: (experiences.length === 0) || selectedId === 'custom',
        });
      }
    }

    return mapped;
  }
);

export const selectExperienceListData = selectAllExperiencesWithCustom;