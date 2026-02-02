import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { AppState } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

// Screens
import { SplashScreen as AppSplashScreen } from './src/screens/SplashScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { AadhaarInputScreen } from './src/screens/AadhaarInputScreen';
import { OTPVerificationScreen } from './src/screens/OTPVerificationScreen';
import { SecuritySetupScreen } from './src/screens/SecuritySetupScreen';
import { AuthenticationScreen } from './src/screens/AuthenticationScreen';
import { LockScreen } from './src/screens/LockScreen';
import { HomeScreen } from './src/screens/HomeScreen';

// Types
import { RootStackParamList } from './src/types';
import { authService } from './src/services/authService';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Prevent splash screen from hiding automatically
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>('Splash');

  useEffect(() => {
    async function prepare() {
      try {
        // Initialize auth state and determine initial route
        await authService.initializeAuthState();
        const authState = authService.getAuthState();
        
        // Determine initial route based on setup completion and authentication
        if (!authState.hasCompletedSetup) {
          setInitialRoute('Login'); // Need to complete registration
        } else if (!authState.isAuthenticated) {
          setInitialRoute('Authentication'); // Need to authenticate (app was closed/reopened)
        } else {
          setInitialRoute('Home'); // Already authenticated
        }
        
        // Simulate loading time
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (e) {
        console.warn(e);
        setInitialRoute('Login'); // Fallback to login if initialization fails
      } finally {
        setAppIsReady(true);
        await SplashScreen.hideAsync();
      }
    }

    prepare();

    // Handle app state changes (background/foreground)
    const handleAppStateChange = async (nextAppState: string) => {
      if (nextAppState === 'active') {
        // App came to foreground - check if user needs to re-authenticate
        const authState = authService.getAuthState();
        if (authState.hasCompletedSetup && !authState.isAuthenticated) {
          // User has completed setup but is not authenticated (app was closed)
          // This will be handled by the Authentication screen
          console.log('🔐 App resumed - authentication required');
        }
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        // App went to background - logout session but keep user data
        await authService.logout();
        console.log('📱 App backgrounded - session logged out');
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
    };
  }, []);

  if (!appIsReady) {
    return null;
  }

  return (
    <>
      <StatusBar style="auto" />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            gestureEnabled: false,
          }}
        >
          <Stack.Screen name="Splash" component={AppSplashScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="AadhaarInput" component={AadhaarInputScreen} />
          <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
          <Stack.Screen name="SecuritySetup" component={SecuritySetupScreen} />
          <Stack.Screen name="Authentication" component={AuthenticationScreen} />
          <Stack.Screen name="LockScreen" component={LockScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
