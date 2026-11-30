import React from 'react';
import { SafeAreaView, View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { sendOtp, confirmOtp, resendOtpCode, clearError, resetOtpFlow } from '../../../store/slices/authSlice';
import AppText from '../../../components/Text/AppText';
import { PhoneStep, OtpStep } from '../components/LoginForm';
import { colors, spacing } from '../../../theme';

const LoginScreen = () => {
  const dispatch = useAppDispatch();
  const { otpSent, phone, debugOtp, loading, error } = useAppSelector((state) => state.auth);

  const handleSendOtp = ({ phone: p, name }) => {
    dispatch(clearError());
    const cleanPhone = p.replace(/\D/g, '');
    dispatch(sendOtp({ phone: cleanPhone, name: name || undefined }));
  };

  const handleVerify = (otp) => {
    dispatch(clearError());
    dispatch(confirmOtp({ phone, otp }));
  };

  const handleResend = () => {
    dispatch(clearError());
    dispatch(resendOtpCode(phone));
  };

  const handleBack = () => {
    dispatch(clearError());
    dispatch(resetOtpFlow());
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.content}>
          <AppText variant="bold" size="xl" style={styles.title}>Welcome</AppText>
          <AppText size="md" color={colors.gray500 || '#666'} style={styles.subtitle}>
            Sign in with your phone number to access your room
          </AppText>
          {!otpSent ? (
            <PhoneStep onSubmit={handleSendOtp} loading={loading} error={error} initialPhone={phone} />
          ) : (
            <OtpStep
              phone={phone}
              debugOtp={debugOtp}
              onSubmit={handleVerify}
              onResend={handleResend}
              onBack={handleBack}
              loading={loading}
              error={error}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background || '#fff' },
  flex: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.xl },
  title: { marginBottom: spacing.xs },
  subtitle: { marginBottom: spacing.lg },
});

export default LoginScreen;