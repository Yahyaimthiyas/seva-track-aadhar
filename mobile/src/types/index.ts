export interface User {
  aadhaarNumber: string;
  fullName: string;
  age: number;
  state: string;
  mobile: string;
  district: string;
}

export interface OTPResponse {
  success: boolean;
  maskedMobile?: string;
  phoneE164?: string;
  message: string;
  user?: Partial<User>;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  hasCompletedSetup: boolean;
  biometricEnabled: boolean;
  pinSet: boolean;
}

export type AuthAction = 
  | { type: 'LOGIN_SUCCESS'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SETUP_COMPLETE' }
  | { type: 'ENABLE_BIOMETRIC' }
  | { type: 'SET_PIN' };

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  AadhaarInput: undefined;
  OTPVerification: { aadhaarNumber: string; maskedMobile: string; phoneE164: string };
  SecuritySetup: { user: Partial<User> };
  Authentication: undefined;
  LockScreen: undefined;
  Home: undefined;
};
