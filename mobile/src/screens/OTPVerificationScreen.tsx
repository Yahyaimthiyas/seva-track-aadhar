import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { RootStackParamList } from '../types';
import { otpService } from '../services/api';

type Props = NativeStackScreenProps<RootStackParamList, 'OTPVerification'>;

export const OTPVerificationScreen: React.FC<Props> = ({ 
  navigation, 
  route 
}) => {
  const { aadhaarNumber, maskedMobile, phoneE164 } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [error, setError] = useState('');

  const inputRefs = useRef<TextInput[]>([]);
  const [completed, setCompleted] = useState(false);


  const requestOtp = async () => {
    // Temporary OTP bypass: do not call backend, just show info message.
    // Original implementation is kept below in comments.
    Alert.alert('Success', 'OTP sent (temporary bypass). Use code 135790 to continue.');

    // try {
    //   setError('');
    //   if (!aadhaarNumber) {
    //     setError('Missing Aadhaar number for verification');
    //     return;
    //   }
    //
    //   const data = await otpService.sendOTP(aadhaarNumber);
    //
    //   if (!data.success) {
    //     throw new Error(data.message || 'Failed to send OTP');
    //   }
    //
    //   Alert.alert('Success', `OTP sent to ${data.maskedMobile || 'your registered mobile'}`);
    // } catch (e: any) {
    //   console.error('❌ OTP Error:', e);
    //   setError(e?.message || 'Network error. Please check your connection.');
    // }
  };

  useEffect(() => {
    startTimer();
    // Auto focus first input
    inputRefs.current[0]?.focus();
    // Send OTP on mount
    requestOtp();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0 && !canResend) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer, canResend]);

  const startTimer = () => {
    setTimer(60);
    setCanResend(false);
  };

  const handleOtpChange = (value: string, index: number) => {
    if (value.length > 1) return; // Prevent multiple characters

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (error) setError('');

    // Auto focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto verify when all digits entered
    if (value && index === 5 && newOtp.every(digit => digit !== '')) {
      setTimeout(() => handleVerifyOTP(newOtp), 100);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async (otpArray = otp) => {
    const otpString = otpArray.join('');
    if (otpString.length !== 6) {
      setError('Please enter complete OTP');
      return;
    }

    // Temporary static OTP bypass: accept 135790 without backend call
    if (otpString === '135790') {
      setCompleted(true);
      Alert.alert('Success', 'OTP verified successfully! (temporary bypass)');
      navigation.navigate('SecuritySetup', {
        user: {
          aadhaarNumber,
          fullName: 'Temporary User',
          mobile: phoneE164 || '',
          district: '',
          state: 'Jharkhand',
          age: 18,
        },
      });
      return;
    }

    // Original backend verification kept for later re-enable
    // setLoading(true);
    // setError('');
    // try {
    //   const data = await otpService.verifyOTP(aadhaarNumber, otpString);
    //   if (data.success) {
    //     setCompleted(true);
    //     Alert.alert('Success', 'OTP verified successfully! 🎉');
    //     navigation.navigate('SecuritySetup', { user: data.user || {} });
    //   } else {
    //     setError(data.message || 'Invalid OTP');
    //     setOtp(['', '', '', '', '', '']);
    //     inputRefs.current[0]?.focus();
    //   }
    // } catch (error: any) {
    //   setError(error?.message || 'Network error. Please check your connection.');
    //   setOtp(['', '', '', '', '', '']);
    //   inputRefs.current[0]?.focus();
    // } finally {
    //   setLoading(false);
    // }

    // Fallback error when wrong OTP entered during bypass
    setError('Invalid OTP. Use 135790 during temporary bypass.');
    setOtp(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();
  };

  const handleResendOTP = async () => {
    setResendLoading(true);
    try {
      await requestOtp();
      Alert.alert('Success', 'OTP resent successfully');
      startTimer();
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Failed to resend');
    } finally {
      setResendLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* OTP Verification Screen */}
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Text style={styles.logo}>🔐</Text>
              </View>
              
              <Text style={styles.headerTitle}>Jharkhand Digital Services</Text>
              <Text style={styles.headerSubtitle}>Secure Registration Portal</Text>
              
              {/* Step Indicator */}
              <View style={styles.stepIndicator}>
                <View style={[styles.step, styles.completedStep]}>
                  <Text style={styles.completedStepText}>✓</Text>
                </View>
                <View style={[styles.stepLine, styles.completedLine]} />
                <View style={[styles.step, styles.activeStep]}>
                  <Text style={styles.activeStepText}>2</Text>
                </View>
                <View style={styles.stepLine} />
                <View style={styles.step}>
                  <Text style={styles.stepText}>3</Text>
                </View>
              </View>
              
              <View style={styles.stepLabels}>
                <Text style={styles.completedStepLabel}>Aadhaar</Text>
                <Text style={styles.activeStepLabel}>Details</Text>
                <Text style={styles.stepLabel}>Security</Text>
              </View>
            </View>

            {/* Main Content */}
            <View style={styles.content}>
              <Text style={styles.title}>OTP Verification</Text>
              <Text style={styles.subtitle}>
                Enter the 6-digit code sent to{'\n'}
                <Text style={styles.mobileNumber}>{maskedMobile}</Text>
              </Text>

              {/* OTP Input */}
              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(ref) => { inputRefs.current[index] = ref!; }}
                    style={[
                      styles.otpInput,
                      digit && styles.otpInputFilled,
                      error && styles.otpInputError,
                    ]}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(value, index)}
                    onKeyPress={({ nativeEvent }) =>
                      handleKeyPress(nativeEvent.key, index)
                    }
                    keyboardType="numeric"
                    maxLength={1}
                    selectTextOnFocus
                  />
                ))}
              </View>

              {error ? (
                <Text style={styles.errorText}>{error}</Text>
              ) : null}

              {/* Timer */}
              <View style={styles.timerContainer}>
                {!canResend ? (
                  <Text style={styles.timerText}>
                    Resend OTP in {formatTime(timer)}
                  </Text>
                ) : (
                  <Button
                    title="Resend OTP"
                    onPress={handleResendOTP}
                    loading={resendLoading}
                    variant="ghost"
                    size="small"
                  />
                )}
              </View>

              <Button
                title="Verify OTP"
                onPress={() => handleVerifyOTP()}
                loading={loading}
                disabled={otp.some(digit => digit === '')}
                style={styles.verifyButton}
              />

              {/* Help */}
              <View style={styles.helpContainer}>
                <Text style={styles.helpIcon}>❓</Text>
                <Text style={styles.helpText}>
                  Didn't receive OTP? Check your SMS or try resending after the timer expires.
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    shadowColor: Colors.shadowColor,
    shadowOffset: Colors.shadowOffset,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  logo: {
    fontSize: 24,
  },
  headerTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: 4,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  step: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeStep: {
    backgroundColor: Colors.primary,
  },
  completedStep: {
    backgroundColor: Colors.success,
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 8,
  },
  completedLine: {
    backgroundColor: Colors.success,
  },
  stepText: {
    ...Typography.caption,
    color: Colors.white,
    fontWeight: '600',
  },
  activeStepText: {
    ...Typography.caption,
    color: Colors.white,
    fontWeight: '700',
  },
  completedStepText: {
    ...Typography.caption,
    color: Colors.white,
    fontWeight: '700',
  },
  stepLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 200,
  },
  stepLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  activeStepLabel: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  completedStepLabel: {
    ...Typography.small,
    color: Colors.success,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  title: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  mobileNumber: {
    fontWeight: '600',
    color: Colors.primary,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  otpInput: {
    width: 45,
    height: 55,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    borderRadius: BorderRadius.md,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '600',
    backgroundColor: Colors.background,
  },
  otpInputFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  otpInputError: {
    borderColor: Colors.error,
  },
  errorText: {
    ...Typography.small,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  timerText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  verifyButton: {
    marginBottom: Spacing.lg,
  },
  helpContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF7ED',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
  },
  helpIcon: {
    fontSize: 16,
    marginRight: Spacing.sm,
  },
  helpText: {
    ...Typography.small,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
});
