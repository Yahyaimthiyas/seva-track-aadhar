import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = 'jharkhand-civic-app-key-2024';

// Simple fallback encryption for Expo Go compatibility
const simpleEncrypt = (data: string): string => {
  try {
    return CryptoJS.AES.encrypt(data, ENCRYPTION_KEY).toString();
  } catch (error) {
    console.log('CryptoJS failed, using simple encoding fallback');
    // Simple encoding fallback for Expo Go (not secure, but functional)
    const combined = data + '|' + ENCRYPTION_KEY;
    return btoa(combined); // Base64 encode
  }
};

const simpleDecrypt = (encryptedData: string): string => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    if (decrypted) return decrypted;
    throw new Error('CryptoJS decrypt failed');
  } catch (error) {
    console.log('CryptoJS decrypt failed, using simple decoding fallback');
    // Simple decoding fallback
    try {
      const decoded = atob(encryptedData); // Base64 decode
      return decoded.split('|')[0]; // Get data part before separator
    } catch (decodeError) {
      return encryptedData; // Return as-is if all fails
    }
  }
};

export const secureStorage = {
  // Encrypt data before storing
  encrypt: (data: string): string => {
    return simpleEncrypt(data);
  },

  // Decrypt data after retrieving
  decrypt: (encryptedData: string): string => {
    return simpleDecrypt(encryptedData);
  },

  // Store PIN securely
  setPIN: async (pin: string): Promise<void> => {
    try {
      console.log('🔐 Storing PIN securely...');
      const encryptedPIN = secureStorage.encrypt(pin);
      await SecureStore.setItemAsync('user_pin', encryptedPIN);
      console.log('✅ PIN stored successfully');
    } catch (err: any) {
      console.error('secureStorage.setPIN failed:', err?.message || err);
      // Fallback to AsyncStorage for Expo Go
      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        const encryptedPIN = secureStorage.encrypt(pin);
        await AsyncStorage.setItem('user_pin', encryptedPIN);
        console.log('✅ PIN stored in AsyncStorage fallback');
      } catch (fallbackErr) {
        throw new Error('Unable to store PIN securely');
      }
    }
  },

  // Verify PIN
  verifyPIN: async (inputPIN: string): Promise<boolean> => {
    try {
      let encryptedPIN = await SecureStore.getItemAsync('user_pin');
      
      // Fallback to AsyncStorage if SecureStore fails
      if (!encryptedPIN) {
        try {
          const AsyncStorage = require('@react-native-async-storage/async-storage').default;
          encryptedPIN = await AsyncStorage.getItem('user_pin');
        } catch (fallbackErr) {
          console.log('AsyncStorage fallback failed');
        }
      }
      
      if (!encryptedPIN) return false;
      
      const storedPIN = secureStorage.decrypt(encryptedPIN);
      return inputPIN === storedPIN;
    } catch (error) {
      console.log('PIN verification failed:', error);
      return false;
    }
  },

  // Check if PIN exists
  hasPIN: async (): Promise<boolean> => {
    try {
      const encryptedPIN = await SecureStore.getItemAsync('user_pin');
      if (encryptedPIN) return true;
      
      // Fallback check
      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        const fallbackPIN = await AsyncStorage.getItem('user_pin');
        return !!fallbackPIN;
      } catch (e) {
        return false;
      }
    } catch (error) {
      return false;
    }
  },

  // Store user data
  setUserData: async (userData: object): Promise<void> => {
    try {
      const encryptedData = secureStorage.encrypt(JSON.stringify(userData));
      await SecureStore.setItemAsync('user_data', encryptedData);
    } catch (err: any) {
      console.error('secureStorage.setUserData failed:', err?.message || err);
      throw new Error('Secure storage not available to save user data');
    }
  },

  // Get user data
  getUserData: async (): Promise<object | null> => {
    try {
      const encryptedData = await SecureStore.getItemAsync('user_data');
      if (!encryptedData) return null;
      
      const userData = secureStorage.decrypt(encryptedData);
      return JSON.parse(userData);
    } catch (error) {
      return null;
    }
  },

  // Biometric settings
  setBiometricEnabled: async (enabled: boolean): Promise<void> => {
    try {
      await SecureStore.setItemAsync('biometric_enabled', enabled.toString());
    } catch (err: any) {
      console.error('secureStorage.setBiometricEnabled failed:', err?.message || err);
      throw new Error('Secure storage not available to save biometric setting');
    }
  },

  getBiometricEnabled: async (): Promise<boolean> => {
    const enabled = await SecureStore.getItemAsync('biometric_enabled');
    return enabled === 'true';
  },

  // Clear all secure data
  clearAll: async (): Promise<void> => {
    await SecureStore.deleteItemAsync('user_pin');
    await SecureStore.deleteItemAsync('user_data');
    await SecureStore.deleteItemAsync('biometric_enabled');
  },
};

export const biometricService = {
  // Check if biometrics are available
  isAvailable: async (): Promise<boolean> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      return hasHardware && isEnrolled;
    } catch (error) {
      console.log('Biometric availability check failed:', error);
      return false;
    }
  },

  // Get supported authentication types
  getSupportedTypes: async (): Promise<LocalAuthentication.AuthenticationType[]> => {
    try {
      return await LocalAuthentication.supportedAuthenticationTypesAsync();
    } catch (error) {
      console.log('Failed to get supported biometric types:', error);
      return [];
    }
  },

  // Get detailed biometric information
  getBiometricInfo: async (): Promise<{
    type: string;
    displayName: string;
    instruction: string;
    icon: string;
    isFingerprint: boolean;
  }> => {
    try {
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      
      // Always show as "Fingerprint Authentication" regardless of actual biometric type
      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        return {
          type: 'fingerprint',
          displayName: 'Fingerprint Authentication',
          instruction: 'Use your biometric authentication',
          icon: '👆',
          isFingerprint: true,
        };
      } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        return {
          type: 'fingerprint',
          displayName: 'Fingerprint Authentication',
          instruction: 'Use your biometric authentication',
          icon: '👆',
          isFingerprint: true,
        };
      } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        return {
          type: 'fingerprint',
          displayName: 'Fingerprint Authentication',
          instruction: 'Place your finger on the sensor',
          icon: '👆',
          isFingerprint: true,
        };
      } else {
        return {
          type: 'fingerprint',
          displayName: 'Fingerprint Authentication',
          instruction: 'Use your device\'s biometric authentication',
          icon: '👆',
          isFingerprint: true,
        };
      }
    } catch (error) {
      return {
        type: 'fingerprint',
        displayName: 'Fingerprint Authentication',
        instruction: 'Use your device\'s biometric authentication',
        icon: '👆',
        isFingerprint: true,
      };
    }
  },

  // Get biometric type description (backward compatibility)
  getBiometricTypeDescription: async (): Promise<string> => {
    const info = await biometricService.getBiometricInfo();
    return info.displayName;
  },

  // Get security level information
  getSecurityLevel: async (): Promise<LocalAuthentication.SecurityLevel> => {
    try {
      return await LocalAuthentication.getEnrolledLevelAsync();
    } catch (error) {
      console.log('Failed to get security level:', error);
      return LocalAuthentication.SecurityLevel.NONE;
    }
  },

  // Check if device has strong biometric security
  hasStrongBiometrics: async (): Promise<boolean> => {
    try {
      const securityLevel = await biometricService.getSecurityLevel();
      return securityLevel === LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG;
    } catch (error) {
      return false;
    }
  },

  // Authenticate with biometrics using native system with enhanced options
  authenticate: async (reason: string = 'Authenticate to access the app'): Promise<boolean> => {
    try {
      // Check if biometrics are available first
      const isAvailable = await biometricService.isAvailable();
      if (!isAvailable) {
        console.log('Biometric authentication not available');
        return false;
      }

      console.log('🔐 Starting native biometric authentication...');
      
      // Get biometric info for better user experience
      const biometricInfo = await biometricService.getBiometricInfo();
      
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: reason,
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use PIN instead',
        disableDeviceFallback: false, // Allow system fallback (PIN/Pattern/Password)
        requireConfirmation: false, // Use device default - important for different sensor types
        // Let the system handle the UI - this adapts automatically to different sensor types
      });
      
      if (result.success) {
        console.log(`✅ ${biometricInfo.displayName} authentication successful`);
        return true;
      } else {
        console.log(`❌ ${biometricInfo.displayName} authentication failed:`, result.error);
        return false;
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return false;
    }
  },

  // Quick authentication for app unlock (simplified UI)
  quickAuthenticate: async (): Promise<boolean> => {
    try {
      const isAvailable = await biometricService.isAvailable();
      if (!isAvailable) return false;

      const biometricInfo = await biometricService.getBiometricInfo();
      
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Use ${biometricInfo.displayName} to unlock`,
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use PIN',
        disableDeviceFallback: false,
        requireConfirmation: false,
      });
      
      return result.success;
    } catch (error) {
      console.error('Quick biometric authentication error:', error);
      return false;
    }
  },
};
