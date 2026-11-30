import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import * as Location from "expo-location";
import { MapPin } from "lucide-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import NeatifyLogo from "../../assets/images/neatifylogo.png";
import { isServiceable } from "../config/serviceAreas";
import { getCustomerHeroBanners } from "../lib/customerApi";
import { supabase, SUPABASE_URL } from "../lib/supabase";
import { COLORS } from "../theme/colors";

const CHARACTER_SLIDE_WIDTH = 240;
const CHARACTER_SLIDE_HEIGHT = 210;

type LocationStatus = "detecting" | "checking" | "serviceable" | "error" | "denied";

export default function LocationAccessScreen() {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [status, setStatus] = useState<LocationStatus>("detecting");

  // 3D Hero character images from hero-images bucket
  const [heroImages, setHeroImages] = useState<any[]>([
    require("../../assets/images/heroimg.png"),
  ]);

  const scrollViewRef = useRef<ScrollView>(null);
  const currentIndexRef = useRef(0);
  const resetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Animation values
  const pinPulse = useSharedValue(1);
  const characterBob = useSharedValue(0);

  // Load 3D hero images from Supabase bucket
  useEffect(() => {
    let isMounted = true;
    const fetchHeroImages = async () => {
      try {
        const data = await getCustomerHeroBanners();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          const valid = data
            .filter((b: any) => Boolean(b && b.image_path))
            .map((b: any) => {
              const path = b.image_path;
              const uri = path.startsWith("http")
                ? path
                : `${SUPABASE_URL}/storage/v1/object/public/hero-images/${path}`;
              return { uri };
            });

          if (valid.length > 0) {
            setHeroImages(valid);
          }
        }
      } catch (err) {
        console.warn("LocationAccessScreen: fallback hero image used:", err);
      }
    };

    fetchHeroImages();
    return () => {
      isMounted = false;
    };
  }, []);

  // Continuous forward circular loop list
  const loopImages = useMemo(() => {
    if (heroImages.length <= 1) return heroImages;
    return [...heroImages, heroImages[0]];
  }, [heroImages]);

  // Fast and clean circular scrolling animation (speed: 1.8 seconds per transition)
  useEffect(() => {
    if (heroImages.length <= 1) return;

    const interval = setInterval(() => {
      const next = currentIndexRef.current + 1;
      currentIndexRef.current = next;

      scrollViewRef.current?.scrollTo({
        x: next * CHARACTER_SLIDE_WIDTH,
        animated: true,
      });

      // When reaching the cloned first image at the end, seamlessly reset to index 0
      if (next === heroImages.length) {
        if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
        resetTimeoutRef.current = setTimeout(() => {
          scrollViewRef.current?.scrollTo({
            x: 0,
            animated: false,
          });
          currentIndexRef.current = 0;
        }, 360);
      }
    }, 1800);

    return () => {
      clearInterval(interval);
      if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
    };
  }, [heroImages.length]);

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    let idx = Math.round(offsetX / CHARACTER_SLIDE_WIDTH);
    if (idx >= heroImages.length) {
      scrollViewRef.current?.scrollTo({ x: 0, animated: false });
      idx = 0;
    }
    currentIndexRef.current = idx;
  };

  useEffect(() => {
    // Pin pulse animation
    pinPulse.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 1500 }),
        withTiming(1, { duration: 1500 })
      ),
      -1,
      true
    );

    // 3D character gentle floating animation
    characterBob.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 1800 }),
        withTiming(0, { duration: 1800 })
      ),
      -1,
      true
    );
  }, []);

  useEffect(() => {
    // Delay location check slightly so user sees the branding first
    const timer = setTimeout(() => {
      checkAndRequestLocation();
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const pinAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pinPulse.value }],
  }));

  const characterAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: characterBob.value }],
  }));

  const navigateNext = async (route: "HomeDrawer" | "ComingSoon") => {
    if (route === "ComingSoon") {
      navigation.replace("ComingSoon");
      return;
    }

    try {
      await supabase.auth.getSession();
      navigation.replace("HomeDrawer");
    } catch (err) {
      console.error("Error checking session during location navigation:", err);
      navigation.replace("HomeDrawer");
    }
  };

  const checkAndRequestLocation = async () => {
    setStatus("detecting");
    try {
      const { status: existingStatus } = await Location.getForegroundPermissionsAsync();

      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status: requestedStatus } = await Location.requestForegroundPermissionsAsync();
        finalStatus = requestedStatus;
      }

      if (finalStatus !== "granted") {
        setStatus("denied");
        return;
      }

      setStatus("checking");

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const serviceable = isServiceable(location.coords.latitude, location.coords.longitude);

      if (serviceable) {
        setStatus("serviceable");
        setTimeout(() => {
          navigateNext("HomeDrawer");
        }, 1200);
      } else {
        setTimeout(() => {
          navigateNext("ComingSoon");
        }, 800);
      }
    } catch (error) {
      console.warn("Location error:", error);
      setStatus("error");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* FESTIVE MOOD BACKGROUND DECORATIONS */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        {/* Warm Golden Festive Aura Orbs */}
        <View style={styles.festiveAuraTop} />
        <View style={styles.festiveAuraCenter} />
        <View style={styles.festiveAuraBottom} />

        {/* Sparkling Festive Stars & Motifs */}
        <Ionicons name="sparkles" size={22} color="#F59E0B" style={styles.sparkle1} />
        <Ionicons name="star" size={15} color="#FBBF24" style={styles.sparkle2} />
        <Ionicons name="sparkles" size={18} color="#D97706" style={styles.sparkle3} />
        <Ionicons name="star" size={13} color="#F59E0B" style={styles.sparkle4} />
        <Ionicons name="sparkles" size={20} color="#F59E0B" style={styles.sparkle5} />
        <Ionicons name="sparkles" size={16} color="#FBBF24" style={styles.sparkle6} />
      </View>

      <View style={[styles.content, isDesktop && styles.desktopContent]}>
        {/* LOGO & FESTIVE BADGE */}
        <Animated.View entering={FadeInUp.duration(600).delay(100)} style={styles.logoContainer}>
          <Image source={NeatifyLogo} style={styles.logo} contentFit="contain" />
          <View style={styles.festiveBadge}>
            <Ionicons name="sparkles" size={12} color="#B45309" style={{ marginRight: 4 }} />
            <Text style={styles.festiveBadgeText}>Festive Season Special</Text>
            <Ionicons name="sparkles" size={12} color="#B45309" style={{ marginLeft: 4 }} />
          </View>
        </Animated.View>

        {/* HERO SECTION */}
        <View style={styles.heroSection}>
          {/* Glowing Pedestal Under 3D Character */}
          <View style={styles.characterPedestal} />

          {/* 3D Character Fast Circular Carousel */}
          <Animated.View
            entering={FadeInDown.duration(600).delay(200)}
            style={[styles.carouselWrapper, characterAnimatedStyle]}
          >
            {heroImages.length === 1 ? (
              <View style={styles.singleImageCell}>
                <Image
                  source={heroImages[0]}
                  style={styles.characterImage}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </View>
            ) : (
              <ScrollView
                ref={scrollViewRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={16}
                decelerationRate="fast"
                snapToInterval={CHARACTER_SLIDE_WIDTH}
                snapToAlignment="center"
                onMomentumScrollEnd={handleMomentumScrollEnd}
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
              >
                {loopImages.map((imgItem, idx) => (
                  <View key={idx} style={styles.imageCell}>
                    <Image
                      source={imgItem}
                      style={styles.characterImage}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                    />
                  </View>
                ))}
              </ScrollView>
            )}
          </Animated.View>

          {/* Location status UI */}
          <Animated.View entering={FadeInDown.duration(600).delay(400)} style={styles.statusContainer}>
            {(status === "detecting" || status === "checking") && (
              <>
                <Animated.View style={[styles.iconContainer, pinAnimatedStyle]}>
                  <View style={styles.iconGlow} />
                  <MapPin size={32} color="#D97706" strokeWidth={2.5} />
                </Animated.View>
                <Text style={styles.statusTitle}>
                  {status === "detecting" ? "Finding your location..." : "Checking service availability..."}
                </Text>
                <Text style={styles.statusDesc}>
                  Getting your festive cleaning pros ready.
                </Text>
              </>
            )}

            {status === "serviceable" && (
              <Animated.View entering={FadeInDown.duration(400)} style={{ alignItems: "center" }}>
                <View style={[styles.iconContainer, { backgroundColor: "#FEF3C7", borderColor: "#FDE68A" }]}>
                  <MapPin size={32} color="#D97706" strokeWidth={2.5} />
                </View>
                <Text style={[styles.statusTitle, { color: "#166534" }]}>
                  ✨ You&apos;re in our service area! ✨
                </Text>
              </Animated.View>
            )}

            {status === "error" && (
              <Animated.View entering={FadeInDown.duration(400)} style={{ alignItems: "center" }}>
                <Text style={styles.statusTitle}>Unable to detect your location</Text>
                <Text style={styles.statusDesc}>Please check your location settings.</Text>
                <TouchableOpacity style={styles.retryBtn} onPress={checkAndRequestLocation}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </Animated.View>
            )}

            {status === "denied" && (
              <Animated.View entering={FadeInDown.duration(400)} style={{ alignItems: "center" }}>
                <Text style={styles.statusTitle}>Permission Denied</Text>
                <Text style={styles.statusDesc}>Location access is needed to find nearby services.</Text>
                <TouchableOpacity style={styles.retryBtn} onPress={checkAndRequestLocation}>
                  <Text style={styles.retryText}>Retry Permission</Text>
                </TouchableOpacity>
              </Animated.View>
            )}
          </Animated.View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDF5", // Festive soft golden ivory base
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  desktopContent: {
    maxWidth: 500,
    alignSelf: "center",
    width: "100%",
  },

  // Festive Mood Glows
  festiveAuraTop: {
    position: "absolute",
    width: 380,
    height: 380,
    borderRadius: 190,
    backgroundColor: "rgba(251, 191, 36, 0.22)",
    top: -120,
    right: -70,
  },
  festiveAuraCenter: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(245, 158, 11, 0.16)",
    top: "22%",
    alignSelf: "center",
  },
  festiveAuraBottom: {
    position: "absolute",
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: "rgba(249, 115, 22, 0.13)",
    bottom: -150,
    left: -100,
  },

  // Decorative Sparkles
  sparkle1: {
    position: "absolute",
    top: 75,
    left: 28,
    opacity: 0.8,
  },
  sparkle2: {
    position: "absolute",
    top: 115,
    right: 32,
    opacity: 0.7,
  },
  sparkle3: {
    position: "absolute",
    top: 220,
    left: 20,
    opacity: 0.75,
  },
  sparkle4: {
    position: "absolute",
    top: 250,
    right: 24,
    opacity: 0.65,
  },
  sparkle5: {
    position: "absolute",
    top: 390,
    left: 35,
    opacity: 0.7,
  },
  sparkle6: {
    position: "absolute",
    top: 420,
    right: 30,
    opacity: 0.75,
  },

  // Header & Logo
  logoContainer: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 5,
  },
  logo: {
    width: 140,
    height: 40,
  },
  festiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(254, 243, 199, 0.95)",
    borderWidth: 1,
    borderColor: "#FDE68A",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    marginTop: 8,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  festiveBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#B45309",
    letterSpacing: 0.2,
  },

  // Hero Section & Character
  heroSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -25,
    position: "relative",
  },
  characterPedestal: {
    position: "absolute",
    top: "38%",
    width: 180,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(245, 158, 11, 0.25)",
    shadowColor: "#D97706",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  carouselWrapper: {
    width: CHARACTER_SLIDE_WIDTH,
    height: CHARACTER_SLIDE_HEIGHT,
    marginBottom: 30,
    zIndex: 10,
    overflow: "hidden",
  },
  scrollView: {
    width: CHARACTER_SLIDE_WIDTH,
    height: CHARACTER_SLIDE_HEIGHT,
  },
  scrollContent: {
    alignItems: "center",
  },
  singleImageCell: {
    width: CHARACTER_SLIDE_WIDTH,
    height: CHARACTER_SLIDE_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  imageCell: {
    width: CHARACTER_SLIDE_WIDTH,
    height: CHARACTER_SLIDE_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  characterImage: {
    width: "100%",
    height: "100%",
  },

  // Status Section
  statusContainer: {
    alignItems: "center",
    minHeight: 150,
    justifyContent: "center",
  },
  iconContainer: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#FEF3C7",
    borderWidth: 1.5,
    borderColor: "#FDE68A",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    position: "relative",
    shadowColor: "#D97706",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  iconGlow: {
    position: "absolute",
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#F59E0B",
    opacity: 0.22,
  },
  statusTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 10,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  statusDesc: {
    fontSize: 15,
    color: "#475569",
    textAlign: "center",
    lineHeight: 22,
    fontWeight: "500",
    paddingHorizontal: 20,
  },
  retryBtn: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 14,
    marginTop: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  retryText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 15,
  },
});
