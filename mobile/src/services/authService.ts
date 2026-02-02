import { secureStorage, biometricService } from './secureStorage';
import { AuthState, User } from '../types';

export class AuthService {
  private static instance: AuthService;
  private authState: AuthState = {
    isAuthenticated: false,
    user: null,
    hasCompletedSetup: false,
    biometricEnabled: false,
    pinSet: false,
  };

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Initialize auth state from secure storage
  async initializeAuthState(): Promise<AuthState> {
    try {
      const userData = await secureStorage.getUserData() as User | null;
      const biometricEnabled = await secureStorage.getBiometricEnabled();
      const pinSet = await this.checkPinExists();

      this.authState = {
        isAuthenticated: false, // Will be set to true after successful auth
        user: userData,
        hasCompletedSetup: !!(userData && pinSet),
        biometricEnabled,
        pinSet,
      };

      console.log('🔐 Auth state initialized:', {
        hasUser: !!userData,
        hasCompletedSetup: this.authState.hasCompletedSetup,
        biometricEnabled,
        pinSet,
      });

      return this.authState;
    } catch (error) {
      console.error('Failed to initialize auth state:', error);
      return this.authState;
    }
  }

  // Check if PIN exists in secure storage
  private async checkPinExists(): Promise<boolean> {
    return await secureStorage.hasPIN();
  }

  // Get current auth state
  getAuthState(): AuthState {
    return { ...this.authState };
  }

  // Determine which screen to navigate to based on auth state
  getInitialRoute(): keyof import('../types').RootStackParamList {
    if (!this.authState.hasCompletedSetup) {
      return 'Login'; // Start registration flow
    }

    if (!this.authState.isAuthenticated) {
      return 'Authentication'; // Need to authenticate
    }

    return 'Home'; // Already authenticated
  }

  // Authenticate user with PIN
  async authenticateWithPin(pin: string): Promise<boolean> {
    try {
      const isValid = await secureStorage.verifyPIN(pin);
      if (isValid) {
        this.authState.isAuthenticated = true;
        console.log('✅ PIN authentication successful');
        return true;
      }
      return false;
    } catch (error) {
      console.error('PIN authentication failed:', error);
      return false;
    }
  }

  // Authenticate user with biometrics
  async authenticateWithBiometrics(reason?: string): Promise<boolean> {
    try {
      if (!this.authState.biometricEnabled) {
        console.log('Biometric authentication not enabled');
        return false;
      }

      const success = await biometricService.authenticate(reason);
      if (success) {
        this.authState.isAuthenticated = true;
        console.log('✅ Biometric authentication successful');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      return false;
    }
  }

  // Quick biometric authentication (for app unlock)
  async quickBiometricAuth(): Promise<boolean> {
    try {
      if (!this.authState.biometricEnabled) return false;

      const success = await biometricService.quickAuthenticate();
      if (success) {
        this.authState.isAuthenticated = true;
        console.log('✅ Quick biometric authentication successful');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Quick biometric authentication failed:', error);
      return false;
    }
  }

  // Complete user setup
  async completeSetup(user: Partial<User>, pin: string, enableBiometric: boolean): Promise<boolean> {
    try {
      // Store user data
      await secureStorage.setUserData(user);

      // Store PIN
      await secureStorage.setPIN(pin);

      // Store biometric preference
      await secureStorage.setBiometricEnabled(enableBiometric);

      // Update auth state
      this.authState = {
        isAuthenticated: true,
        user: user as User,
        hasCompletedSetup: true,
        biometricEnabled: enableBiometric,
        pinSet: true,
      };

      console.log('✅ User setup completed successfully');
      return true;
    } catch (error) {
      console.error('Failed to complete setup:', error);
      return false;
    }
  }

  // Logout user (session only - keeps user data for quick re-auth)
  async logout(): Promise<void> {
    try {
      this.authState.isAuthenticated = false;
      console.log('🔓 User session logged out');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  // Full logout - clears everything and requires full registration again
  async fullLogout(): Promise<void> {
    try {
      await this.clearAllData();
      console.log('🔓 Full logout completed - all data cleared');
    } catch (error) {
      console.error('Full logout failed:', error);
    }
  }

  // Clear all user data (for account deletion or reset)
  async clearAllData(): Promise<void> {
    try {
      await secureStorage.clearAll();
      this.authState = {
        isAuthenticated: false,
        user: null,
        hasCompletedSetup: false,
        biometricEnabled: false,
        pinSet: false,
      };
      console.log('🗑️ All user data cleared');
    } catch (error) {
      console.error('Failed to clear user data:', error);
    }
  }

  // Check if biometric authentication is available and enabled
  async isBiometricAuthAvailable(): Promise<boolean> {
    try {
      const isAvailable = await biometricService.isAvailable();
      return isAvailable && this.authState.biometricEnabled;
    } catch (error) {
      return false;
    }
  }

  // Get biometric info for UI display
  async getBiometricInfo() {
    try {
      return await biometricService.getBiometricInfo();
    } catch (error) {
      return {
        type: 'biometric',
        displayName: 'Biometric Authentication',
        instruction: 'Use your device\'s biometric authentication',
        icon: '🔐',
        isFingerprint: false,
      };
    }
  }

  // Update biometric settings
  async updateBiometricSettings(enabled: boolean): Promise<boolean> {
    try {
      await secureStorage.setBiometricEnabled(enabled);
      this.authState.biometricEnabled = enabled;
      console.log(`🔐 Biometric authentication ${enabled ? 'enabled' : 'disabled'}`);
      return true;
    } catch (error) {
      console.error('Failed to update biometric settings:', error);
      return false;
    }
  }

  // Change PIN
  async changePin(oldPin: string, newPin: string): Promise<boolean> {
    try {
      // Verify old PIN first
      const isOldPinValid = await secureStorage.verifyPIN(oldPin);
      if (!isOldPinValid) {
        console.log('❌ Old PIN verification failed');
        return false;
      }

      // Set new PIN
      await secureStorage.setPIN(newPin);
      console.log('✅ PIN changed successfully');
      return true;
    } catch (error) {
      console.error('Failed to change PIN:', error);
      return false;
    }
  }
}

// Export singleton instance
export const authService = AuthService.getInstance();
