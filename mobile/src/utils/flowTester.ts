// Flow Tester Utility for Jharkhand Civic App
// This utility helps verify that all user flows work correctly

import { authService } from '../services/authService';

export class FlowTester {
  
  // Test Scenario 1: Manual Logout Flow
  static async testManualLogout(): Promise<boolean> {
    try {
      console.log('🧪 Testing Scenario 1: Manual Logout Flow');
      
      // Simulate user being logged in with completed setup
      const initialState = authService.getAuthState();
      console.log('Initial state:', {
        hasCompletedSetup: initialState.hasCompletedSetup,
        isAuthenticated: initialState.isAuthenticated
      });
      
      // Perform full logout (as done in HomeScreen)
      await authService.fullLogout();
      
      // Check final state
      const finalState = authService.getAuthState();
      const success = !finalState.hasCompletedSetup && !finalState.isAuthenticated && !finalState.user;
      
      console.log('Final state after fullLogout:', {
        hasCompletedSetup: finalState.hasCompletedSetup,
        isAuthenticated: finalState.isAuthenticated,
        user: finalState.user
      });
      
      console.log(`✅ Scenario 1 ${success ? 'PASSED' : 'FAILED'}: Manual logout clears all data`);
      return success;
      
    } catch (error) {
      console.error('❌ Scenario 1 FAILED:', error);
      return false;
    }
  }
  
  // Test Scenario 2: App Close/Reopen Flow
  static async testAppCloseReopen(): Promise<boolean> {
    try {
      console.log('🧪 Testing Scenario 2: App Close/Reopen Flow');
      
      // Simulate user with completed setup
      await authService.completeSetup(
        { fullName: 'Test User', aadhaarNumber: '123456789012', mobile: '9876543210', district: 'Test', state: 'Test', age: 25 },
        '123456',
        true
      );
      
      const afterSetup = authService.getAuthState();
      console.log('After setup:', {
        hasCompletedSetup: afterSetup.hasCompletedSetup,
        isAuthenticated: afterSetup.isAuthenticated
      });
      
      // Simulate app going to background (session logout only)
      await authService.logout();
      
      // Check state after session logout
      const afterSessionLogout = authService.getAuthState();
      const success = afterSessionLogout.hasCompletedSetup && !afterSessionLogout.isAuthenticated && !!afterSessionLogout.user;
      
      console.log('After session logout:', {
        hasCompletedSetup: afterSessionLogout.hasCompletedSetup,
        isAuthenticated: afterSessionLogout.isAuthenticated,
        user: !!afterSessionLogout.user
      });
      
      // Test route determination
      const route = authService.getInitialRoute();
      const routeCorrect = route === 'Authentication';
      
      console.log(`Route determination: ${route} (should be 'Authentication')`);
      console.log(`✅ Scenario 2 ${success && routeCorrect ? 'PASSED' : 'FAILED'}: App close keeps data, requires auth`);
      
      return success && routeCorrect;
      
    } catch (error) {
      console.error('❌ Scenario 2 FAILED:', error);
      return false;
    }
  }
  
  // Test Scenario 3: Reset from Lock Screen
  static async testResetFromLockScreen(): Promise<boolean> {
    try {
      console.log('🧪 Testing Scenario 3: Reset from Lock Screen Flow');
      
      // Simulate user with completed setup but not authenticated (lock screen scenario)
      await authService.completeSetup(
        { fullName: 'Test User', aadhaarNumber: '123456789012', mobile: '9876543210', district: 'Test', state: 'Test', age: 25 },
        '123456',
        true
      );
      await authService.logout(); // Session logout to simulate lock screen
      
      const beforeReset = authService.getAuthState();
      console.log('Before reset (lock screen state):', {
        hasCompletedSetup: beforeReset.hasCompletedSetup,
        isAuthenticated: beforeReset.isAuthenticated,
        user: !!beforeReset.user
      });
      
      // Perform full logout (as done in AuthenticationScreen reset)
      await authService.fullLogout();
      
      // Check final state
      const afterReset = authService.getAuthState();
      const success = !afterReset.hasCompletedSetup && !afterReset.isAuthenticated && !afterReset.user;
      
      console.log('After reset:', {
        hasCompletedSetup: afterReset.hasCompletedSetup,
        isAuthenticated: afterReset.isAuthenticated,
        user: afterReset.user
      });
      
      // Test route determination
      const route = authService.getInitialRoute();
      const routeCorrect = route === 'Login';
      
      console.log(`Route determination: ${route} (should be 'Login')`);
      console.log(`✅ Scenario 3 ${success && routeCorrect ? 'PASSED' : 'FAILED'}: Reset clears all data`);
      
      return success && routeCorrect;
      
    } catch (error) {
      console.error('❌ Scenario 3 FAILED:', error);
      return false;
    }
  }
  
  // Run all flow tests
  static async runAllTests(): Promise<void> {
    console.log('🚀 Starting Flow Tests for Jharkhand Civic App');
    console.log('================================================');
    
    const results = await Promise.all([
      this.testManualLogout(),
      this.testAppCloseReopen(),
      this.testResetFromLockScreen()
    ]);
    
    const passed = results.filter(r => r).length;
    const total = results.length;
    
    console.log('================================================');
    console.log(`📊 Test Results: ${passed}/${total} scenarios passed`);
    
    if (passed === total) {
      console.log('🎉 All user flows implemented correctly!');
    } else {
      console.log('⚠️  Some flows need attention');
    }
  }
  
  // Quick state checker
  static logCurrentState(): void {
    const state = authService.getAuthState();
    const route = authService.getInitialRoute();
    
    console.log('📱 Current App State:');
    console.log('- Has Completed Setup:', state.hasCompletedSetup);
    console.log('- Is Authenticated:', state.isAuthenticated);
    console.log('- Has User Data:', !!state.user);
    console.log('- Biometric Enabled:', state.biometricEnabled);
    console.log('- PIN Set:', state.pinSet);
    console.log('- Initial Route:', route);
  }
}

// Export for easy testing in development
export const testFlows = FlowTester.runAllTests;
export const checkState = FlowTester.logCurrentState;
