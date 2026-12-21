
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

interface WhyChooseUsProps {
  onBookNow?: () => void;
}

interface Feature {
  icon: string;
  iconFamily: 'Ionicons' | 'MaterialCommunityIcons';
  title: string;
  description: string;
}

interface WhyChooseUsData {
  title: string;
  subtitle: string;
  features: Feature[];
  bottom_title: string;
  bottom_desc: string;
  bottom_button_text: string;
}

const DEFAULT_DATA: WhyChooseUsData = {
  title: "Why Choose The Neatify Team?",
  subtitle: "We make home services simple, reliable and stress-free.",
  features: [
    {
      icon: "shield-check-outline",
      iconFamily: "MaterialCommunityIcons",
      title: "Verified & Trained Professionals",
      description: "Skilled experts you can trust.",
    },
    {
      icon: "pricetag-outline",
      iconFamily: "Ionicons",
      title: "Transparent Pricing",
      description: "No hidden charges. Pay what you see.",
    },
    {
      icon: "time-outline",
      iconFamily: "Ionicons",
      title: "On-Time Service",
      description: "Punctual and reliable service at your doorstep.",
    },
    {
      icon: "happy-outline",
      iconFamily: "Ionicons",
      title: "Customer Satisfaction",
      description: "We ensure quality service every time.",
    },
  ],
  bottom_title: "Sparkling Clean in a Flash ⚡",
  bottom_desc:
    "Short on time? Let our top-rated professionals refresh your home instantly with our signature Express Cleaning service.",
  bottom_button_text: "Book Flash Help Services Now",
};

export default function WhyChooseUs({ onBookNow }: WhyChooseUsProps) {
  const { theme, isDark } = useTheme();
  const data: WhyChooseUsData = DEFAULT_DATA;

  const renderIcon = (feature: Feature) => {
    const iconColor = isDark ? '#FFC928' : '#111827';
    if (feature.iconFamily === 'MaterialCommunityIcons') {
      return (
        <MaterialCommunityIcons
          name={feature.icon as any}
          size={22}
          color={iconColor}
        />
      );
    }

    return (
      <Ionicons
        name={feature.icon as any}
        size={22}
        color={iconColor}
      />
    );
  };

  return (
    <View style={styles.container}>
      {/* Section A: Why Choose The Neatify Team? */}
      <View
        style={[
          styles.whyCardShadow,
          {
            borderColor: isDark ? theme.border : 'rgba(255, 201, 40, 0.35)',
            backgroundColor: isDark ? theme.surfaceVariant : '#FEF7DF',
          },
        ]}
      >
        <LinearGradient
          colors={
            isDark
              ? [theme.surfaceVariant, theme.surface]
              : ['#FEF7DF', '#FFFBF0', '#FEF4D1']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.whyCardInner}
        >
          <View style={styles.topHeaderRow}>
            <View style={styles.topHeaderText}>
              <Text style={[styles.title, { color: isDark ? theme.text : '#111827' }]}>
                {data.title}
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? theme.textMuted : '#4B5563' }]}>
                {data.subtitle}
              </Text>
            </View>

            <View style={styles.shieldBadge} pointerEvents="none">
              <Svg width={52} height={52} viewBox="0 0 92 92">
                <Defs>
                  <SvgLinearGradient id="shieldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#FFE169" />
                    <Stop offset="55%" stopColor="#FFC928" />
                    <Stop offset="100%" stopColor="#E5A00D" />
                  </SvgLinearGradient>
                  <SvgLinearGradient id="shieldInner" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor="#FFE98A" />
                    <Stop offset="100%" stopColor="#F5B718" />
                  </SvgLinearGradient>
                </Defs>
                <Path
                  d="M73 6 L75 11.5 L80.5 13.5 L75 15.5 L73 21 L71 15.5 L65.5 13.5 L71 11.5 Z"
                  fill="#F59E0B"
                />
                <Path
                  d="M44 12 L73 23 V44 C73 62.5 59.5 75.5 44 81.5 C28.5 75.5 15 62.5 15 44 V23 Z"
                  fill="url(#shieldOuter)"
                  stroke="#E5A00D"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                />
                <Path
                  d="M44 17.5 L67.5 26.5 V44 C67.5 59.5 56.5 70.5 44 75.8 C31.5 70.5 20.5 59.5 20.5 44 V26.5 Z"
                  fill="url(#shieldInner)"
                />
                <Path
                  d="M31.5 46 L40.5 55 L57.5 36.5"
                  fill="none"
                  stroke="#111827"
                  strokeWidth={5.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </View>

          <View
            style={[
              styles.divider,
              { backgroundColor: isDark ? theme.border : 'rgba(17, 24, 39, 0.08)' },
            ]}
          />

          <View style={styles.featuresContainer}>
            {data.features.map((feature, index) => (
              <View
                key={index}
                style={[
                  styles.featureItem,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.04)'
                      : 'rgba(255, 255, 255, 0.72)',
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'rgba(255, 201, 40, 0.25)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 201, 40, 0.18)'
                        : '#FFF1B8',
                      borderColor: isDark
                        ? 'rgba(255, 201, 40, 0.32)'
                        : 'rgba(255, 201, 40, 0.5)',
                    },
                  ]}
                >
                  {renderIcon(feature)}
                </View>

                <View style={styles.featureTextContainer}>
                  <Text
                    style={[
                      styles.featureTitle,
                      { color: isDark ? theme.text : '#111827' },
                    ]}
                  >
                    {feature.title}
                  </Text>
                  <Text
                    style={[
                      styles.featureDesc,
                      { color: isDark ? theme.textMuted : '#4B5563' },
                    ]}
                  >
                    {feature.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </LinearGradient>
      </View>

      {/* Section B: Express Cleaning Promotional Card */}
      <View style={styles.promoCardShadow}>
        <LinearGradient
          colors={['#FFC928', '#FFD44D', '#FFC107']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.promoCardInner}
        >
          {/* Decorative background elements */}
          <View style={styles.promoDecoration} pointerEvents="none">
            <Svg width={150} height={150} viewBox="0 0 150 150">
              <Circle cx="115" cy="35" r="56" fill="rgba(255, 255, 255, 0.22)" />
              <Circle cx="132" cy="112" r="38" fill="rgba(17, 24, 39, 0.06)" />
              <Path
                d="M114 16 L117 24 L125 27 L117 30 L114 38 L111 30 L103 27 L111 24 Z"
                fill="rgba(255, 255, 255, 0.55)"
              />
              <Path
                d="M84 36 L86 41 L91 43 L86 45 L84 50 L82 45 L77 43 L82 41 Z"
                fill="rgba(255, 255, 255, 0.4)"
              />
            </Svg>
          </View>

          <View style={styles.promoContent}>
            <Text style={styles.promoTitle}>{data.bottom_title}</Text>

            <Text style={styles.promoDesc}>{data.bottom_desc}</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={data.bottom_button_text}
              onPress={onBookNow}
              style={({ pressed }) => [
                styles.bookBtn,
                pressed && styles.bookBtnPressed,
              ]}
            >
              <Text style={styles.bookBtnText}>{data.bottom_button_text}</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFC928" />
            </Pressable>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    marginBottom: 16,
    paddingHorizontal: 16,
    gap: 14,
  },
  whyCardShadow: {
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  whyCardInner: {
    borderRadius: 19,
    padding: 18,
    overflow: 'hidden',
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topHeaderText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '400',
  },
  shieldBadge: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  featuresContainer: {
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureTextContainer: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  promoCardShadow: {
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  promoCardInner: {
    borderRadius: 20,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  promoDecoration: {
    position: 'absolute',
    top: -10,
    right: -10,
    zIndex: 1,
  },
  promoContent: {
    zIndex: 2,
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.3,
    marginBottom: 8,
    paddingRight: 28,
  },
  promoDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#1F2937',
    fontWeight: '500',
    marginBottom: 16,
  },
  bookBtn: {
    backgroundColor: '#111827',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 2,
  },
  bookBtnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14.5,
  },
});
