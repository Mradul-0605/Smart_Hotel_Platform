import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import BottomSheet from './BottomSheet';
import AppText from '../Text/AppText';
import PrimaryButton from '../Button/PrimaryButton';
import { spacing, colors } from '../../theme';
const ConfirmationModal = memo(({
  visible,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  destructive = false
}) => {
  return <BottomSheet visible={visible} onClose={onClose} height={0.35}>
      <View style={styles.container}>
        <AppText variant="semiBold" size="lg" color={colors.black} style={styles.title}>
          {title}
        </AppText>
        <AppText size="md" color={colors.gray500} style={styles.message}>
          {message}
        </AppText>
        <View style={styles.actions}>
          <PrimaryButton title={cancelText} onPress={onClose} style={[styles.button, styles.cancelButton]} />
          <PrimaryButton title={confirmText} onPress={onConfirm} style={[styles.button, destructive && styles.destructiveButton]} />
        </View>
      </View>
    </BottomSheet>;
});
ConfirmationModal.displayName = 'ConfirmationModal';
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: spacing.md
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs
  },
  message: {
    textAlign: 'center',
    marginBottom: spacing.xl
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  button: {
    flex: 1,
    marginHorizontal: spacing.xs
  },
  cancelButton: {
    backgroundColor: colors.gray200
  },
  destructiveButton: {
    backgroundColor: colors.red500
  }
});
export default ConfirmationModal;
