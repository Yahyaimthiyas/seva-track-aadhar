import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing } from '../constants/theme';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const { width, height } = Dimensions.get('window');

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    StatusBar.setBarStyle('light-content');
    
    // Start animations
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Navigate after animations
    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.white, Colors.gradientEnd]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Security Indicators */}
      <View style={styles.securityIndicators}>
        <View style={styles.securityItem}>
          <View style={styles.securityDot} />
          <Text style={styles.securityText}>Secure Connection</Text>
        </View>
        <Text style={styles.shieldIcon}>🛡️</Text>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Jharkhand Emblem */}
          <View style={styles.emblem}>
            <Text style={styles.emblemText}>🏛️</Text>
          </View>
          
          {/* Checkmark Animation */}
          <Animated.View style={[styles.checkmark, { opacity: fadeAnim }]}>
            <Text style={styles.checkmarkText}>✓</Text>
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={[
            styles.textContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.title}>Government of</Text>
          <Text style={styles.title}>Jharkhand</Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.subtitle}>Clean & Green</Text>
          <Text style={styles.subtitle}>Jharkhand</Text>
          
          <Text style={styles.hindi}>स्वच्छ और हरित झारखंड</Text>
        </Animated.View>

        {/* Bottom Info */}
        <Animated.View
          style={[
            styles.bottomInfo,
            { opacity: fadeAnim },
          ]}
        >
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📱</Text>
            <Text style={styles.infoText}>Digital India</Text>
            <Text style={styles.infoIcon}>🔒</Text>
            <Text style={styles.infoText}>Secure</Text>
          </View>
        </Animated.View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.dots}>
          <View style={[styles.dot, styles.activeDot]} />
          <View style={styles.dot} />
        </View>
        
        <View style={styles.footerInfo}>
          <Text style={styles.footerIcon}>🌿</Text>
          <Text style={styles.footerTitle}>Ministry of Environment</Text>
          <Text style={styles.footerSubtitle}>Forest & Climate Change</Text>
        </View>
        
        <Text style={styles.version}>v2.1.0</Text>
        <Text style={styles.updated}>Updated</Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  securityIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: Spacing.lg,
  },
  securityItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  securityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success,
    marginRight: Spacing.xs,
  },
  securityText: {
    ...Typography.caption,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  shieldIcon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  emblem: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: Spacing.lg,
  },
  emblemText: {
    fontSize: 48,
  },
  checkmark: {
    position: 'absolute',
    bottom: -10,
    right: -10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.success,
  },
  checkmarkText: {
    color: Colors.white,
    textAlign: 'center',
    lineHeight: 32,
    fontSize: 18,
    fontWeight: 'bold',
  },
  textContainer: {
    alignItems: 'center',
  },
  title: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  divider: {
    width: 100,
    height: 2,
    backgroundColor: Colors.textMuted,
    marginVertical: Spacing.md,
  },
  subtitle: {
    ...Typography.heading2,
    color: Colors.primary,
    fontWeight: '600',
    textAlign: 'center',
  },
  hindi: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  bottomInfo: {
    marginTop: Spacing.xxl,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIcon: {
    fontSize: 16,
    marginHorizontal: Spacing.xs,
  },
  infoText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginHorizontal: Spacing.xs,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  dots: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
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
  footerInfo: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  footerIcon: {
    fontSize: 20,
    marginBottom: Spacing.xs,
      },
  footerTitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  footerSubtitle: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  version: {
    ...Typography.small,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  updated: {
    ...Typography.small,
    color: Colors.textMuted,
  },
});
