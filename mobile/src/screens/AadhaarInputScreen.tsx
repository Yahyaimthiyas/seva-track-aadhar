import React, { useState, useRef } from 'react';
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

type Props = NativeStackScreenProps<RootStackParamList, 'AadhaarInput'>;

export const AadhaarInputScreen: React.FC<Props> = ({ navigation }) => {
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<TextInput>(null);

  const formatAadhaar = (text: string) => {
    // Remove all non-digits
    const cleaned = text.replace(/\D/g, '');
    
    // Format as XXXX XXXX XXXX
    const formatted = cleaned.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
    return formatted.slice(0, 14); // 12 digits + 2 spaces
  };

  const validateAadhaar = (aadhaar: string): boolean => {
    const cleaned = aadhaar.replace(/\s/g, '');
    return /^\d{12}$/.test(cleaned);
  };

  const handleAadhaarChange = (text: string) => {
    const formatted = formatAadhaar(text);
    setAadhaarNumber(formatted);
    
    if (error) {
      setError('');
    }
  };

  const handleSendOTP = async () => {
    if (!validateAadhaar(aadhaarNumber)) {
      setError('Please enter a valid 12-digit Aadhaar number');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const cleanAadhaar = aadhaarNumber.replace(/\s/g, '');

      // Original backend OTP request (commented out for temporary static OTP bypass)
      // const response = await otpService.sendOTP(cleanAadhaar);
      // if (response.success) {
      //   navigation.navigate('OTPVerification', {
      //     aadhaarNumber: cleanAadhaar,
      //     maskedMobile: response.maskedMobile || '',
      //     phoneE164: response.phoneE164 || '',
      //   });
      // } else {
      //   setError(response.message || 'Failed to send OTP');
      // }

      // Temporary bypass: navigate directly to OTP screen without network call
      navigation.navigate('OTPVerification', {
        aadhaarNumber: cleanAadhaar,
        maskedMobile: 'XXXX-XXXX-XXXX',
        phoneE164: '+910000000000',
      });
    } catch (error: any) {
      setError(error.message || 'Temporary OTP bypass failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Header with Steps */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Text style={styles.logo}>🏛️</Text>
              </View>
              
              <Text style={styles.headerTitle}>सुरक्षित पंजीकरण</Text>
              <Text style={styles.headerSubtitle}>Secure Registration</Text>
              
              <View style={styles.stepIndicator}>
                <View style={[styles.step, styles.activeStep]}>
                  <Text style={styles.activeStepText}>1</Text>
                </View>
                <View style={styles.stepLine} />
                <View style={styles.step}>
                  <Text style={styles.stepText}>2</Text>
                </View>
                <View style={styles.stepLine} />
                <View style={styles.step}>
                  <Text style={styles.stepText}>3</Text>
                </View>
              </View>
              
              <View style={styles.stepLabels}>
                <Text style={styles.activeStepLabel}>Aadhaar</Text>
                <Text style={styles.stepLabel}>Details</Text>
                <Text style={styles.stepLabel}>Security</Text>
              </View>
            </View>

            {/* Main Content */}
            <View style={styles.content}>
              <View style={styles.iconContainer}>
                <Text style={styles.icon}>🆔</Text>
              </View>
              
              <Text style={styles.title}>Aadhaar Verification</Text>
              <Text style={styles.subtitle}>Enter your 12-digit Aadhaar number</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Aadhaar Number</Text>
                <TextInput
                  ref={inputRef}
                  style={[styles.input, error && styles.inputError]}
                  value={aadhaarNumber}
                  onChangeText={handleAadhaarChange}
                  placeholder="XXXX XXXX XXXX"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  maxLength={14}
                  autoFocus
                />
                {error ? (
                  <Text style={styles.errorText}>{error}</Text>
                ) : null}
              </View>

              <Button
                title="Send OTP"
                onPress={handleSendOTP}
                loading={loading}
                disabled={!validateAadhaar(aadhaarNumber)}
                style={styles.sendButton}
              />

              <View style={styles.securityInfo}>
                <Text style={styles.infoIcon}>ℹ️</Text>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Secure & Private</Text>
                  <Text style={styles.infoText}>
                    Your Aadhaar details are encrypted and protected by government security standards.
                  </Text>
                </View>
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
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 8,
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
  iconContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  icon: {
    fontSize: 48,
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
  },
  inputContainer: {
    marginBottom: Spacing.xl,
  },
  inputLabel: {
    ...Typography.caption,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  input: {
    borderWidth: 2,
    borderColor: Colors.textMuted,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 2,
    textAlign: 'center',
    backgroundColor: Colors.background,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    ...Typography.small,
    color: Colors.error,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  sendButton: {
    marginBottom: Spacing.xl,
  },
  securityInfo: {
    flexDirection: 'row',
    backgroundColor: '#EBF8FF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.info,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    ...Typography.caption,
    color: Colors.info,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoText: {
    ...Typography.small,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
