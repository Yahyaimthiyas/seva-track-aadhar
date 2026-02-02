import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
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

type Props = NativeStackScreenProps<RootStackParamList, 'Authentication'>;

const { width } = Dimensions.get('window');

export const AuthenticationScreen: React.FC<Props> = ({ navigation }) => {
  const [authMethod, setAuthMethod] = useState<'biometric' | 'pin'>('biometric');
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricInfo, setBiometricInfo] = useState({
    type: 'biometric',
    displayName: 'Biometric Authentication',
    instruction: 'Use your device\'s biometric authentication',
    icon: '🔐',
    isFingerprint: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const maxAttempts = 3;

  const pinInputRefs = useRef<TextInput[]>([]);
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const available = await authService.isBiometricAuthAvailable();
      setBiometricAvailable(available);
      
      if (available) {
        const info = await authService.getBiometricInfo();
        setBiometricInfo(info);
        // Automatically try biometric authentication
        setTimeout(() => handleBiometricAuth(), 500);
      } else {
        setAuthMethod('pin');
      }
    } catch (error) {
      console.error('Failed to initialize authentication:', error);
      setAuthMethod('pin');
    }
  };

  const handleBiometricAuth = async () => {
    if (!biometricAvailable) return;

    setLoading(true);
    setError('');

    try {
      const success = await authService.quickBiometricAuth();
      
      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.replace('Home');
      } else {
        setError(`${biometricInfo.displayName} authentication failed`);
        setAuthMethod('pin');
        // Focus first PIN input
        setTimeout(() => pinInputRefs.current[0]?.focus(), 300);
      }
    } catch (error) {
      setError('Authentication error occurred');
      setAuthMethod('pin');
    } finally {
      setLoading(false);
    }
  };

  const handlePinChange = (value: string, index: number) => {
    if (value.length > 1) return;

    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);

    if (error) setError('');

    // Haptic feedback
    if (value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    // Auto focus next input
    if (value && index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }

    // Auto verify when PIN complete
    if (value && index === 5 && newPin.every(digit => digit !== '')) {
      setTimeout(() => handlePinAuth(newPin), 300);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace') {
      if (!pin[index] && index > 0) {
        pinInputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePinAuth = async (pinArray = pin) => {
    const pinString = pinArray.join('');
    if (pinString.length !== 6) return;

    setLoading(true);
    setError('');

    try {
      const isValid = await authService.authenticateWithPin(pinString);
      
      if (isValid) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.replace('Home');
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        
        if (newAttempts >= maxAttempts) {
          Alert.alert(
            'Too Many Attempts',
            'You have exceeded the maximum number of PIN attempts. Please try again later.',
            [{ text: 'OK' }]
          );
        } else {
          setError(`Incorrect PIN. ${maxAttempts - newAttempts} attempts remaining.`);
          shakePin();
        }
        
        setPin(['', '', '', '', '', '']);
        pinInputRefs.current[0]?.focus();
      }
    } catch (error) {
      setError('Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const shakePin = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const switchToBiometric = () => {
    if (biometricAvailable) {
      setAuthMethod('biometric');
      setError('');
      handleBiometricAuth();
    }
  };

  const renderPinInput = () => (
    <Animated.View 
      style={[
        styles.pinContainer,
        { transform: [{ translateX: shakeAnimation }] }
      ]}
    >
      {pin.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            if (ref) pinInputRefs.current[index] = ref;
          }}
          style={[
            styles.pinInput,
            digit && styles.pinInputFilled,
            error && styles.pinInputError,
          ]}
          value={digit}
          onChangeText={(value) => handlePinChange(value, index)}
          onKeyPress={({ nativeEvent }) =>
            handleKeyPress(nativeEvent.key, index)
          }
          keyboardType="numeric"
          maxLength={1}
          secureTextEntry
          selectTextOnFocus
          editable={!loading && attempts < maxAttempts}
        />
      ))}
    </Animated.View>
  );

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Text style={styles.logo}>🛡️</Text>
            </View>
            <Text style={styles.title}>Jharkhand Digital Services</Text>
            <Text style={styles.subtitle}>Secure Access</Text>
          </View>

          {/* Authentication Content */}
          <View style={styles.authContainer}>
            {authMethod === 'biometric' ? (
              <View style={styles.biometricSection}>
                <View style={[
                  styles.biometricIcon,
                  biometricInfo.isFingerprint && styles.fingerprintIcon
                ]}>
                  <Text style={styles.biometricEmoji}>{biometricInfo.icon}</Text>
                </View>
                
                <Text style={styles.biometricTitle}>
                  {biometricInfo.displayName} Authentication
                </Text>
                
                <Text style={styles.biometricInstruction}>
                  {biometricInfo.instruction}
                </Text>

                {error && <Text style={styles.errorText}>{error}</Text>}

                <View style={styles.biometricActions}>
                  <Button
                    title={`Use ${biometricInfo.displayName}`}
                    onPress={handleBiometricAuth}
                    loading={loading}
                    style={styles.biometricButton}
                  />
                  
                  <TouchableOpacity
                    style={styles.switchButton}
                    onPress={() => setAuthMethod('pin')}
                  >
                    <Text style={styles.switchButtonText}>Use PIN instead</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.pinSection}>
                <Text style={styles.pinTitle}>Enter Your PIN</Text>
                <Text style={styles.pinSubtitle}>
                  Enter your 6-digit PIN to access the app
                </Text>

                {renderPinInput()}

                {error && <Text style={styles.errorText}>{error}</Text>}

                {biometricAvailable && (
                  <TouchableOpacity
                    style={styles.switchButton}
                    onPress={switchToBiometric}
                    disabled={loading}
                  >
                    <Text style={styles.switchButtonText}>
                      Use {biometricInfo.displayName} instead
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              🔒 Your data is protected with 256-bit encryption
            </Text>
            
            <TouchableOpacity
              style={styles.clearDataButton}
              onPress={() => {
                Alert.alert(
                  'Reset App',
                  'This will permanently delete all your data and you will need to complete Aadhaar verification and setup again. Are you sure?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { 
                      text: 'Reset App', 
                      style: 'destructive',
                      onPress: async () => {
                        await authService.fullLogout();
                        navigation.reset({
                          index: 0,
                          routes: [{ name: 'Login' }],
                        });
                      }
                    },
                  ]
                );
              }}
            >
              <Text style={styles.clearDataText}>Reset App & Clear Data</Text>
            </TouchableOpacity>
          </View>
        </View>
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
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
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
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  logo: {
    fontSize: 32,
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
  },
  authContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
    justifyContent: 'center',
  },
  biometricSection: {
    alignItems: 'center',
  },
  biometricIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  fingerprintIcon: {
    backgroundColor: Colors.success,
  },
  biometricEmoji: {
    fontSize: 40,
    color: Colors.white,
  },
  biometricTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  biometricInstruction: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  biometricActions: {
    width: '100%',
    alignItems: 'center',
  },
  biometricButton: {
    width: '100%',
    marginBottom: Spacing.lg,
  },
  pinSection: {
    alignItems: 'center',
  },
  pinTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  pinSubtitle: {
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
  switchButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  switchButtonText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '500',
    textAlign: 'center',
  },
  errorText: {
    ...Typography.small,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  footerText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  clearDataButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  clearDataText: {
    ...Typography.small,
    color: Colors.error,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
