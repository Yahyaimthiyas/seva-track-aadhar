# Jharkhand Civic App - User Flow Implementation

## Scenario 1: Manual Logout
**Flow:** Home → Logout Button → Confirmation → Login → Aadhaar → OTP → Setup → Home

### Implementation Details:
1. **Home Screen**: User taps "Logout" button
2. **Confirmation Dialog**: 
   - Title: "Logout"
   - Message: "Are you sure you want to logout? This will clear all your data and you will need to complete Aadhaar verification and setup again."
   - Actions: Cancel / Logout (destructive)
3. **Full Logout Process**:
   - Calls `authService.fullLogout()`
   - Clears ALL user data from secure storage
   - Resets authentication state completely
4. **Navigation**: `navigation.reset()` to Login screen (prevents going back)
5. **Registration Flow**: User must complete full registration again
   - Login → AadhaarInput → OTPVerification → SecuritySetup → Home

### Code Location:
- `HomeScreen.tsx`: `handleLogout()` and `performLogout()`
- `authService.ts`: `fullLogout()` method

---

## Scenario 2: App Close/Reopen
**Flow:** Home → Close App → Reopen App → Authentication (PIN/Fingerprint) → Home

### Implementation Details:
1. **App Goes to Background**:
   - AppState listener detects 'background' or 'inactive'
   - Calls `authService.logout()` (session only)
   - Keeps user data intact, only clears authentication status
2. **App Reopens**:
   - App initialization checks auth state
   - `hasCompletedSetup = true` but `isAuthenticated = false`
   - Routes to Authentication screen
3. **Authentication Screen**:
   - Automatically attempts biometric authentication
   - Fallback to PIN entry if biometric fails
   - Shows "Fingerprint Authentication" regardless of device type
4. **Successful Auth**: `navigation.replace('Home')`

### Code Location:
- `App.tsx`: AppState listener and route determination
- `AuthenticationScreen.tsx`: Biometric and PIN authentication
- `authService.ts`: `logout()` method (session only)

---

## Scenario 3: Reset from Lock Screen
**Flow:** Authentication → "Reset App & Clear Data" → Login → Full Registration

### Implementation Details:
1. **Authentication Screen**: User taps "Reset App & Clear Data" link
2. **Confirmation Dialog**:
   - Title: "Reset App"
   - Message: "This will permanently delete all your data and you will need to complete Aadhaar verification and setup again. Are you sure?"
   - Actions: Cancel / Reset App (destructive)
3. **Full Reset Process**:
   - Calls `authService.fullLogout()`
   - Clears ALL user data from secure storage
   - Resets authentication state completely
4. **Navigation**: `navigation.reset()` to Login screen
5. **Full Registration Required**: Same as Scenario 1

### Code Location:
- `AuthenticationScreen.tsx`: "Reset App & Clear Data" button handler
- `authService.ts`: `fullLogout()` method

---

## Technical Implementation

### AuthService Methods:
```typescript
// Session logout only (Scenario 2)
async logout(): Promise<void> {
  this.authState.isAuthenticated = false;
  // Keeps user data intact
}

// Full logout with data clearing (Scenarios 1 & 3)
async fullLogout(): Promise<void> {
  await this.clearAllData();
  // Clears everything, requires full registration
}
```

### Route Determination Logic:
```typescript
getInitialRoute(): keyof RootStackParamList {
  if (!this.authState.hasCompletedSetup) {
    return 'Login'; // Scenarios 1 & 3 after logout
  }
  if (!this.authState.isAuthenticated) {
    return 'Authentication'; // Scenario 2 after app reopen
  }
  return 'Home'; // Already authenticated
}
```

### App Lifecycle Handling:
```typescript
// In App.tsx
const handleAppStateChange = async (nextAppState: string) => {
  if (nextAppState === 'background' || nextAppState === 'inactive') {
    await authService.logout(); // Session logout only
  }
};
```

---

## User Experience Summary

| Scenario | Trigger | Data Cleared | Next Screen | Registration Required |
|----------|---------|--------------|-------------|----------------------|
| Manual Logout | Logout button | ✅ All data | Login | ✅ Full Aadhaar + Setup |
| App Close/Reopen | App lifecycle | ❌ No data | Authentication | ❌ PIN/Fingerprint only |
| Reset from Lock | Reset button | ✅ All data | Login | ✅ Full Aadhaar + Setup |

---

## Security Features

1. **Biometric Consistency**: All biometric types show as "Fingerprint Authentication"
2. **Navigation Security**: Uses `navigation.reset()` for logout scenarios to prevent back navigation
3. **Data Protection**: Clear separation between session logout and full data clearing
4. **User Awareness**: Clear confirmation dialogs explaining consequences
5. **Automatic Session Management**: App lifecycle events handled transparently
