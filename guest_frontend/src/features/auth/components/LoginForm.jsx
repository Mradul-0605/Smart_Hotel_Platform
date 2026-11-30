import React, { useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import AppText from '../../../components/Text/AppText';
import PrimaryButton from '../../../components/Button/PrimaryButton';
import { colors, spacing, radius, typography } from '../../../theme';

export const PhoneStep = ({ onSubmit, loading, error, initialPhone = '' }) => {
  const [phone, setPhone] = useState(initialPhone);
  const [name, setName] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const validatePhone = (text) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setPhoneError('Phone must be 10-15 digits');
      return false;
    }
    setPhoneError('');
    return true;
  };

  const handlePhoneChange = (text) => {
    const digits = text.replace(/\D/g, '');
    setPhone(digits);
    validatePhone(digits);
  };

  const handleSubmit = () => {
    const digits = phone.replace(/\D/g, '');
    if (!validatePhone(digits)) return;
    onSubmit({ phone: digits, name: name.trim() });
  };

  return (
    <View style={styles.container}>
      <AppText variant="semiBold" size="lg" style={styles.label}>Phone number</AppText>
      <TextInput
        style={styles.input}
        placeholder="9876543210"
        placeholderTextColor={colors.gray400 || '#999'}
        keyboardType="phone-pad"
        value={phone}
        onChangeText={handlePhoneChange}
        maxLength={15}
      />
      <AppText variant="semiBold" size="lg" style={styles.label}>Name (first-time guests)</AppText>
      <TextInput
        style={styles.input}
        placeholder="Your name"
        placeholderTextColor={colors.gray400 || '#999'}
        value={name}
        onChangeText={setName}
      />
      {phoneError ? <AppText size="sm" color={colors.error || 'red'} style={styles.error}>{phoneError}</AppText> : null}
      {error ? <AppText size="sm" color={colors.error || 'red'} style={styles.error}>{error}</AppText> : null}
      <PrimaryButton
        title="Send OTP"
        fullWidth
        loading={loading}
        disabled={!phone || phone.length < 10}
        onPress={handleSubmit}
        style={styles.button}
      />
    </View>
  );
};

export const OtpStep = ({ phone, debugOtp, onSubmit, onResend, onBack, loading, error }) => {
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');

  const validateOtp = (text) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length !== 6) {
      setOtpError('OTP must be exactly 6 digits');
      return false;
    }
    setOtpError('');
    return true;
  };

  const handleOtpChange = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 6);
    setOtp(digits);
    validateOtp(digits);
  };

  const handleSubmit = () => {
    if (!validateOtp(otp)) return;
    onSubmit(otp);
  };

  return (
    <View style={styles.container}>
      <AppText variant="semiBold" size="lg" style={styles.label}>Enter the code sent to {phone}</AppText>
      <TextInput
        style={styles.input}
        placeholder="123456"
        placeholderTextColor={colors.gray400 || '#999'}
        keyboardType="number-pad"
        value={otp}
        onChangeText={handleOtpChange}
        maxLength={6}
      />
      {debugOtp ? (
        <View style={styles.debugBox}>
          <AppText size="sm" variant="semiBold" color={colors.primary}>Demo mode -- your OTP is {debugOtp}</AppText>
        </View>
      ) : null}
      {otpError ? <AppText size="sm" color={colors.error || 'red'} style={styles.error}>{otpError}</AppText> : null}
      {error ? <AppText size="sm" color={colors.error || 'red'} style={styles.error}>{error}</AppText> : null}
      <PrimaryButton
        title="Verify & Continue"
        fullWidth
        loading={loading}
        disabled={otp.length !== 6}
        onPress={handleSubmit}
        style={styles.button}
      />
      <View style={styles.row}>
        <AppText size="sm" color={colors.gray500 || '#666'} onPress={onBack}>Change number</AppText>
        <AppText size="sm" color={colors.primary} onPress={onResend}>Resend code</AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%' },
  label: { marginBottom: spacing.xs, marginTop: spacing.md },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300 || '#ddd',
    borderRadius: radius.button || 12,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    fontSize: typography.sizes.md,
    color: colors.black,
  },
  debugBox: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.button || 12,
    backgroundColor: colors.primary ? `${colors.primary}22` : '#eef',
  },
  error: { marginTop: spacing.xs },
  button: { marginTop: spacing.lg },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
});