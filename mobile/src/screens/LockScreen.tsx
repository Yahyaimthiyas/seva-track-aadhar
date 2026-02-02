import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { RootStackParamList } from '../types';
import { secureStorage, biometricService } from '../services/secureStorage';

type Props = NativeStackScreenProps<RootStackParamList, 'LockScreen'>;

const { width, height } = Dimensions.get('window');

export const LockScreen: React.FC<Props> = ({ navigation }) => {
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [attempts, setAttempts] = useState(0);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [showBiometric, setShowBiometric] = useState(true);
  
  const shakeAnimation = useRef(new Animated.Value(0)).current;
  const rippleAnimation = useRef(new Animated.Value(0)).current;
  const inputRefs = useRef<TextInput[]>([]);

  useEffect(() => {
    checkBiometricStatus();
    attemptBiometricAuth();
  }, []);

  const checkBiometricStatus = async () => {
    const enabled = await secureStorage.getBiometricEnabled();
    const available = await biometricService.isAvailable();
    setBiometricEnabled(enabled && available);
  };

  const attemptBiometricAuth = async () => {
    const enabled = await secureStorage.getBiometricEnabled();
    const available = await biometricService.isAvailable();
    
    if (enabled && available && showBiometric) {
      setTimeout(async () => {
        const success = await biometricService.authenticate();
        if (success) {
          handleSuccessfulAuth();
        }
      }, 500);
    }
  };

  const handlePinChange = (value: string, index: number) => {
    if (value.length > 1) return;

    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);

    // Haptic feedback
    if (value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    // Auto focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto verify when complete
    if (value && index === 5 && newPin.every(digit => digit !== '')) {
      setTimeout(() => verifyPin(newPin), 100);
    }
  };

  const verifyPin = async (pinArray = pin) => {
    const pinString = pinArray.join('');
    const isCorrect = await secureStorage.verifyPIN(pinString);

    if (isCorrect) {
      handleSuccessfulAuth();
    } else {
      handleFailedAuth();
    }
  };

  const handleSuccessfulAuth = () => {
    // Success haptic
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    // Ripple effect
    Animated.sequence([
      Animated.timing(rippleAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(rippleAnimation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      navigation.replace('Home');
    }, 500);
  };

  const handleFailedAuth = () => {
    setAttempts(prev => prev + 1);
    
    // Error haptic
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    
    // Shake animation
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();

    // Clear PIN
    setPin(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();

    if (attempts >= 2) {
      Alert.alert(
        'Too Many Attempts',
        'Please try again later or contact support.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleBiometricPress = async () => {
    const success = await biometricService.authenticate();
    if (success) {
      handleSuccessfulAuth();
    }
  };

  const renderNumberPad = () => {
    const numbers = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
      ['', 0, '⌫']
    ];

    return (
      <View style={styles.numberPad}>
        {numbers.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.numberRow}>
            {row.map((num, colIndex) => (
              <TouchableOpacity
                key={colIndex}
                style={[
                  styles.numberButton,
                  num === '' && styles.numberButtonEmpty,
                ]}
                onPress={() => {
                  if (num === '⌫') {
                    // Backspace
                    const lastFilledIndex = pin.findLastIndex(digit => digit !== '');
                    if (lastFilledIndex >= 0) {
                      const newPin = [...pin];
                      newPin[lastFilledIndex] = '';
                      setPin(newPin);
                      inputRefs.current[lastFilledIndex]?.focus();
                    }
                  } else if (num !== '') {
                    // Number press
                    const firstEmptyIndex = pin.findIndex(digit => digit === '');
                    if (firstEmptyIndex >= 0) {
                      handlePinChange(num.toString(), firstEmptyIndex);
                    }
                  }
                  
                  if (num !== '' && num !== '⌫') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }
                }}
                disabled={num === ''}
              >
                <Text style={[
                  styles.numberButtonText,
                  num === '⌫' && styles.backspaceText,
                ]}>
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Ripple Effect */}
        <Animated.View
          style={[
            styles.rippleEffect,
            {
              opacity: rippleAnimation,
              transform: [
                {
                  scale: rippleAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 4],
                  }),
                },
              ],
            },
          ]}
        />

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>🏛️</Text>
          </View>
          <Text style={styles.title}>Jharkhand Civic</Text>
          <Text style={styles.subtitle}>Secure Access</Text>
        </View>

        {/* PIN Input */}
        <Animated.View
          style={[
            styles.pinSection,
            { transform: [{ translateX: shakeAnimation }] },
          ]}
        >
          <Text style={styles.pinTitle}>Enter Your PIN</Text>
          
          <View style={styles.pinContainer}>
            {pin.map((digit, index) => (
              <View key={index} style={styles.pinDotContainer}>
                <View
                  style={[
                    styles.pinDot,
                    digit && styles.pinDotFilled,
                  ]}
                />
                <TextInput
                  ref={(ref) => (inputRefs.current[index] = ref!)}
                  style={styles.hiddenInput}
                  value={digit}
                  onChangeText={(value) => handlePinChange(value, index)}
                  keyboardType="numeric"
                  maxLength={1}
                  secureTextEntry
                  caretHidden
                />
              </View>
            ))}
          </View>

          {attempts > 0 && (
            <Text style={styles.errorText}>
              Incorrect PIN. {3 - attempts} attempts remaining.
            </Text>
          )}
        </Animated.View>

        {/* Number Pad */}
        {renderNumberPad()}

        {/* Biometric Button */}
        {biometricEnabled && (
          <TouchableOpacity
            style={styles.biometricButton}
            onPress={handleBiometricPress}
          >
            <View style={styles.biometricIcon}>
              <Text style={styles.biometricEmoji}>👆</Text>
            </View>
            <Text style={styles.biometricText}>Use Biometric</Text>
          </TouchableOpacity>
        )}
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
    paddingHorizontal: Spacing.lg,
  },
  rippleEffect: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.success,
    marginTop: -50,
    marginLeft: -50,
    zIndex: 1000,
  },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xl,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  logo: {
    fontSize: 32,
  },
  title: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  pinSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  pinTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xl,
  },
  pinContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: width * 0.6,
    marginBottom: Spacing.lg,
  },
  pinDotContainer: {
    position: 'relative',
  },
  pinDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    backgroundColor: 'transparent',
  },
  pinDotFilled: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 20,
    height: 20,
    opacity: 0,
  },
  errorText: {
    ...Typography.small,
    color: Colors.error,
    textAlign: 'center',
  },
  numberPad: {
    flex: 1,
    justifyContent: 'center',
  },
  numberRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.lg,
  },
  numberButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: Colors.shadowOffset,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  numberButtonEmpty: {
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  numberButtonText: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  backspaceText: {
    fontSize: 20,
  },
  biometricButton: {
    alignItems: 'center',
    paddingBottom: Spacing.xl,
  },
  biometricIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  biometricEmoji: {
    fontSize: 20,
    color: Colors.white,
  },
  biometricText: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '500',
  },
});
