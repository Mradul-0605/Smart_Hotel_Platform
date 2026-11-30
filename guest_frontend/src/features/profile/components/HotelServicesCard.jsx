import React, { memo, useCallback, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import AppText from '../../../components/Text/AppText';
import BaseCard from '../../../components/Card/BaseCard';
import { colors, spacing, radius } from '../../../theme';
import { ReceptionIcon, HousekeepingIcon, MaintenanceIcon } from '../../../assets/icons';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { sendNotification, selectNotificationSending } from '../../../store/slices/notificationSlice';

const HotelServicesCard = memo(() => {
  const dispatch = useAppDispatch();
  const sending = useAppSelector(selectNotificationSending);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedType, setSelectedType] = useState(null);
  const [message, setMessage] = useState('');

  const services = [
    { id: 'reception', label: 'Reception', icon: <ReceptionIcon size={24} color={colors.gray700} />, type: 'reception' },
    { id: 'housekeeping', label: 'Housekeeping', icon: <HousekeepingIcon size={24} color={colors.gray700} />, type: 'housekeeping' },
    { id: 'maintenance', label: 'Maintenance', icon: <MaintenanceIcon size={24} color={colors.gray700} />, type: 'maintenance' },
  ];

  const handleServicePress = useCallback((type) => {
    setSelectedType(type);
    setMessage('');
    setModalVisible(true);
  }, []);

  const handleSend = useCallback(() => {
    if (!message.trim()) {
      Alert.alert('Error', 'Please enter a message.');
      return;
    }
    dispatch(sendNotification({ type: selectedType, message: message.trim() }))
      .unwrap()
      .then(() => {
        setModalVisible(false);
        Alert.alert('Success', 'Notification sent successfully.');
      })
      .catch((err) => {
        Alert.alert('Error', err || 'Failed to send notification.');
      });
  }, [dispatch, selectedType, message]);

  return (
    <>
      <BaseCard elevated padding="base" style={styles.card}>
        <View style={styles.row}>
          {services.map(service => (
            <TouchableOpacity
              key={service.id}
              style={styles.serviceButton}
              onPress={() => handleServicePress(service.type)}
              accessibilityLabel={service.label}
            >
              <View style={styles.iconCircle}>{service.icon}</View>
              <AppText size="sm" color={colors.black} style={styles.label}>
                {service.label}
              </AppText>
            </TouchableOpacity>
          ))}
        </View>
      </BaseCard>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <AppText variant="semiBold" size="lg" color={colors.black} style={styles.modalTitle}>
              Send to {selectedType?.charAt(0).toUpperCase() + selectedType?.slice(1)}
            </AppText>
            <TextInput
              style={styles.textInput}
              placeholder="Enter your message..."
              placeholderTextColor={colors.gray400}
              multiline
              numberOfLines={4}
              value={message}
              onChangeText={setMessage}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
                disabled={sending}
              >
                <AppText size="md" color={colors.white}>Cancel</AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.sendButton]}
                onPress={handleSend}
                disabled={sending}
              >
                <AppText size="md" color={colors.white}>
                  {sending ? 'Sending...' : 'Send'}
                </AppText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
});

HotelServicesCard.displayName = 'HotelServicesCard';

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.base,
    marginVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  serviceButton: {
    alignItems: 'center',
    padding: spacing.sm,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    marginTop: spacing.xs,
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
  },
  modalTitle: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    color: colors.black,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
    minHeight: 44,
  },
  cancelButton: {
    backgroundColor: colors.gray500,
  },
  sendButton: {
    backgroundColor: colors.primary,
  },
});

export default HotelServicesCard;