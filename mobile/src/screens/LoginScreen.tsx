import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const { width } = Dimensions.get('window');

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoEmoji}>🏛️</Text>
            </View>
          </View>
          
          <Text style={styles.title}>Jharkhand Civic</Text>
          <Text style={styles.subtitle}>Issue Reporting</Text>
          <Text style={styles.description}>Secure Login Portal</Text>
        </View>

        {/* Login Card */}
        <View style={styles.loginCard}>
          <Text style={styles.welcomeTitle}>Welcome Back</Text>
          <Text style={styles.welcomeSubtitle}>Choose your preferred login method</Text>

          <View style={styles.buttonContainer}>
            <Button
              title="Login with Aadhaar"
              onPress={() => navigation.navigate('AadhaarInput')}
              variant="primary"
              size="large"
              style={styles.primaryButton}
              icon={<Text style={styles.buttonIcon}>🆔</Text>}
            />

            <Button
              title="Login with DigiLocker"
              onPress={() => {
                // TODO: Implement DigiLocker login
                alert('DigiLocker login coming soon!');
              }}
              variant="secondary"
              size="large"
              style={styles.secondaryButton}
              icon={<Text style={styles.buttonIcon}>🔒</Text>}
            />

            <View style={styles.orContainer}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or</Text>
              <View style={styles.orLine} />
            </View>

            <Button
              title="Continue as Guest"
              onPress={() => {
                // TODO: Implement guest mode
                alert('Guest mode coming soon!');
              }}
              variant="ghost"
              size="medium"
              icon={<Text style={styles.buttonIcon}>👤</Text>}
            />
          </View>

          <View style={styles.securityInfo}>
            <Text style={styles.securityIcon}>🔒</Text>
            <Text style={styles.securityText}>
              Secured by Government of Jharkhand
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.dots}>
            <View style={styles.dot} />
            <View style={[styles.dot, styles.activeDot]} />
          </View>
          <Text style={styles.footerText}>Digital India Initiative</Text>
          <Text style={styles.versionText}>Version 2.1.0</Text>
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
    paddingHorizontal: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  logo: {
    marginBottom: Spacing.md,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: Colors.shadowOffset,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  logoEmoji: {
    fontSize: 32,
    color: Colors.white,
  },
  title: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: 4,
  },
  description: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  loginCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    marginVertical: Spacing.lg,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  welcomeTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  welcomeSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  primaryButton: {
    marginBottom: Spacing.md,
  },
  secondaryButton: {
    marginBottom: Spacing.lg,
  },
  buttonIcon: {
    fontSize: 18,
    marginRight: Spacing.sm,
  },
  orContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.textMuted,
  },
  orText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginHorizontal: Spacing.md,
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  securityIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  securityText: {
    ...Typography.small,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: Spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: Colors.primary,
  },
  footerText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  versionText: {
    ...Typography.small,
    color: Colors.textMuted,
  },
});
