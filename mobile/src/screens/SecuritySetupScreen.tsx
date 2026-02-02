import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/Button';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { RootStackParamList } from '../types';
import { secureStorage, biometricService } from '../services/secureStorage';
import { authService } from '../services/authService';

type Props = NativeStackScreenProps<RootStackParamList, 'SecuritySetup'>;

const { width } = Dimensions.get('window');

export const SecuritySetupScreen: React.FC<Props> = ({ navigation, route }) => {
  const { user } = route.params;
  const [step, setStep] = useState<'pin' | 'confirm' | 'biometric'>('pin');
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [confirmPin, setConfirmPin] = useState(['', '', '', '', '', '']);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricInfo, setBiometricInfo] = useState({
    type: 'biometric',
    displayName: 'Biometric Authentication',
    instruction: 'Use your device\'s biometric authentication',
    icon: '🔐',
    isFingerprint: false,
  });
  const [hasStrongBiometrics, setHasStrongBiometrics] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pinInputRefs = useRef<TextInput[]>([]);
  const confirmPinInputRefs = useRef<TextInput[]>([]);

  React.useEffect(() => {
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    const available = await biometricService.isAvailable();
    setBiometricAvailable(available);
    if (available) {
      setBiometricEnabled(true); // Enable by default if available
      const info = await biometricService.getBiometricInfo();
      const strongBiometrics = await biometricService.hasStrongBiometrics();
      setBiometricInfo(info);
      setHasStrongBiometrics(strongBiometrics);
      console.log(`📱 Biometric type detected: ${info.displayName} (${info.type})`);
      console.log(`🔒 Strong biometrics: ${strongBiometrics}`);
    }
  };

  const handlePinChange = (value: string, index: number) => {
    if (value.length > 1) return; // Prevent multiple characters

    const currentPin = step === 'pin' ? pin : confirmPin;
    const newPin = [...currentPin];
    newPin[index] = value;
    
    if (step === 'pin') {
      setPin(newPin);
    } else {
      setConfirmPin(newPin);
    }

    if (error) setError('');

    // Haptic feedback
    if (value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    // Auto focus next input
    if (value && index < 5) {
      const refs = step === 'pin' ? pinInputRefs : confirmPinInputRefs;
      refs.current[index + 1]?.focus();
    }

    // Auto proceed when PIN complete
    if (value && index === 5 && newPin.every(digit => digit !== '')) {
      if (step === 'pin') {
        setTimeout(() => {
          setStep('confirm');
          confirmPinInputRefs.current[0]?.focus();
        }, 300);
      } else {
        setTimeout(() => handleConfirmPin(newPin), 300);
      }
    }
  };

  const handleKeyPress = (key: string, index: number, currentStep: 'pin' | 'confirm') => {
    if (key === 'Backspace') {
      const currentPin = currentStep === 'pin' ? pin : confirmPin;
      const refs = currentStep === 'pin' ? pinInputRefs : confirmPinInputRefs;
      
      if (!currentPin[index] && index > 0) {
        refs.current[index - 1]?.focus();
      }
    }
  };

  const handleConfirmPin = async (confirmPinArray = confirmPin) => {
    const pinString = pin.join('');
    const confirmPinString = confirmPinArray.join('');

    if (pinString !== confirmPinString) {
      setError('PINs do not match. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setConfirmPin(['', '', '', '', '', '']);
      confirmPinInputRefs.current[0]?.focus();
      return;
    }

    try {
      await secureStorage.setPIN(pinString);
      setStep('biometric');
    } catch (error) {
      setError('Failed to save PIN. Please try again.');
    }
  };

  const handleBiometricSetup = async () => {
    if (biometricEnabled && biometricAvailable) {
      setLoading(true);
      
      const success = await biometricService.authenticate(
        `Use your ${biometricInfo.displayName.toLowerCase()} to enable biometric authentication for the Jharkhand Civic App`
      );
      
      setLoading(false);
      
      if (!success) {
        Alert.alert(
          'Biometric Setup',
          `${biometricInfo.displayName} authentication failed. You can enable it later in settings.`,
          [
            { text: 'Continue without biometric', onPress: completeSetup },
            { text: 'Try again', onPress: handleBiometricSetup },
          ]
        );
        return;
      }
      
      // Success haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    await secureStorage.setBiometricEnabled(biometricEnabled);
    completeSetup();
  };

  const completeSetup = async () => {
    setLoading(true);
    
    try {
      const pinString = pin.join('');
      const success = await authService.completeSetup(user, pinString, biometricEnabled);
      
      if (success) {
        // Success haptic
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        Alert.alert(
          'Setup Complete!',
          `Your account has been set up successfully. You can now access the app using your PIN${biometricEnabled ? ` or ${biometricInfo.displayName.toLowerCase()}` : ''}.`,
          [{ text: 'Continue', onPress: () => navigation.navigate('Home') }]
        );
      } else {
        throw new Error('Setup failed');
      }
    } catch (error) {
      setError('Failed to complete setup. Please try again.');
      setLoading(false);
    }
  };

  const renderPinInput = (currentPin: string[], refs: React.MutableRefObject<TextInput[]>, stepType: 'pin' | 'confirm') => (
    <View style={styles.pinContainer}>
      {currentPin.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => (refs.current[index] = ref!)}
          style={[
            styles.pinInput,
            digit && styles.pinInputFilled,
            error && styles.pinInputError,
          ]}
          value={digit}
          onChangeText={(value) => handlePinChange(value, index)}
          onKeyPress={({ nativeEvent }) =>
            handleKeyPress(nativeEvent.key, index, stepType)
          }
          keyboardType="numeric"
          maxLength={1}
          secureTextEntry
          selectTextOnFocus
        />
      ))}
    </View>
  );

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Text style={styles.logo}>🛡️</Text>
            </View>
            
            <Text style={styles.headerTitle}>Jharkhand Digital Services</Text>
            <Text style={styles.headerSubtitle}>Secure Registration Portal</Text>
            
            {/* Step Indicator */}
            <View style={styles.stepIndicator}>
              <View style={[styles.step, styles.completedStep]}>
                <Text style={styles.completedStepText}>1</Text>
              </View>
              <View style={[styles.stepLine, styles.completedLine]} />
              <View style={[styles.step, styles.completedStep]}>
                <Text style={styles.completedStepText}>2</Text>
              </View>
              <View style={[styles.stepLine, styles.completedLine]} />
              <View style={[styles.step, styles.activeStep]}>
                <Text style={styles.activeStepText}>3</Text>
              </View>
            </View>
            
            <View style={styles.stepLabels}>
              <Text style={styles.completedStepLabel}>Aadhaar</Text>
              <Text style={styles.completedStepLabel}>Details</Text>
              <Text style={styles.activeStepLabel}>Security</Text>
            </View>
          </View>

          {/* Main Content */}
          <View style={styles.content}>
            <Text style={styles.title}>Setup Security</Text>
            <Text style={styles.subtitle}>Create your secure access credentials</Text>

            {step === 'pin' && (
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Create 6-Digit PIN</Text>
                {renderPinInput(pin, pinInputRefs, 'pin')}
                {error && <Text style={styles.errorText}>{error}</Text>}
              </View>
            )}

            {step === 'confirm' && (
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Confirm PIN</Text>
                {renderPinInput(confirmPin, confirmPinInputRefs, 'confirm')}
                {error && <Text style={styles.errorText}>{error}</Text>}
              </View>
            )}

            {step === 'biometric' && (
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Enable Fingerprint Security</Text>
                <Text style={styles.stepDescription}>
                  {biometricAvailable 
                    ? 'Use your device\'s built-in fingerprint authentication for quick and secure access'
                    : 'Fingerprint authentication is not available on this device'
                  }
                </Text>

                <View style={styles.biometricContainer}>
                  <View style={[
                    styles.biometricIcon,
                    biometricInfo.isFingerprint && styles.fingerprintIcon
                  ]}>
                    <Text style={styles.biometricEmoji}>
                      {biometricAvailable ? biometricInfo.icon : '🚫'}
                    </Text>
                  </View>
                  
                  <Text style={styles.biometricStatus}>
                    {biometricAvailable 
                      ? `${biometricInfo.displayName} detected`
                      : 'No biometric authentication available'
                    }
                  </Text>

                  {biometricAvailable && (
                    <>
                      <Text style={styles.biometricInstruction}>
                        {biometricInfo.instruction}
                      </Text>
                      
                      <View style={styles.biometricFeatures}>
                        <Text style={styles.featureText}>✓ Uses your phone's native security</Text>
                        <Text style={styles.featureText}>✓ {biometricInfo.displayName} authentication</Text>
                        <Text style={styles.featureText}>✓ Hardware-level encryption</Text>
                        {hasStrongBiometrics && (
                          <Text style={styles.featureText}>✓ Strong biometric security</Text>
                        )}
                      </View>
                    </>
                  )}
                </View>

                {biometricAvailable && (
                  <View style={styles.biometricActions}>
                    <Button
                      title="Enable Fingerprint Authentication"
                      onPress={handleBiometricSetup}
                      loading={loading}
                      style={styles.enableBiometricButton}
                    />
                    
                    <TouchableOpacity
                      style={styles.skipButton}
                      onPress={() => {
                        setBiometricEnabled(false);
                        completeSetup();
                      }}
                    >
                      <Text style={styles.skipButtonText}>Skip for now</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {!biometricAvailable && (
                  <Button
                    title="Complete Registration"
                    onPress={() => {
                      setBiometricEnabled(false);
                      completeSetup();
                    }}
                    loading={loading}
                    style={styles.completeButton}
                  />
                )}

                <View style={styles.encryptionInfo}>
                  <Text style={styles.encryptionIcon}>🔒</Text>
                  <Text style={styles.encryptionText}>256-bit encryption</Text>
                </View>

                <Text style={styles.termsText}>
                  By continuing, you agree to our Terms & Conditions
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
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
    backgroundColor: Colors.warning,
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
    color: Colors.warning,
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
  },
  stepContent: {
    flex: 1,
    alignItems: 'center',
  },
  stepTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.lg,
  },
  stepDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  pinContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  pinInput: {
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
  pinInputFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  pinInputError: {
    borderColor: Colors.error,
  },
  errorText: {
    ...Typography.small,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  biometricContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.textMuted,
  },
  biometricIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    shadowColor: Colors.shadowColor,
    shadowOffset: Colors.shadowOffset,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  biometricEmoji: {
    fontSize: 32,
    color: Colors.white,
  },
  fingerprintIcon: {
    backgroundColor: Colors.success,
  },
  biometricStatus: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  biometricInstruction: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.md,
    fontStyle: 'italic',
  },
  biometricFeatures: {
    alignItems: 'flex-start',
    marginTop: Spacing.sm,
  },
  featureText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    textAlign: 'left',
  },
  biometricActions: {
    width: '100%',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  enableBiometricButton: {
    marginBottom: Spacing.md,
    width: '100%',
  },
  skipButton: {
    marginBottom: Spacing.xl,
  },
  skipButtonText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '500',
  },
  encryptionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  encryptionIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  encryptionText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  completeButton: {
    marginBottom: Spacing.md,
  },
  termsText: {
    ...Typography.small,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
