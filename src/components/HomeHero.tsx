import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");
const HERO_IMAGE_WIDTH = Math.round(width * 0.46);

interface HomeHeroProps {
  onBookNow?: () => void;
  heroImages?: any[];
  heroImage?: any;
}

export default function HomeHero({ onBookNow, heroImages, heroImage }: HomeHeroProps) {
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(15)).current;

  const detailsOpacity = useRef(new Animated.Value(0)).current;
  const detailsTranslateY = useRef(new Animated.Value(10)).current;

  const scrollViewRef = useRef<ScrollView>(null);
  const currentIndexRef = useRef(0);
  const isDraggingRef = useRef(false);
  const resetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Normalize image list
  const imageList = useMemo(() => {
    if (Array.isArray(heroImages) && heroImages.length > 0) {
      const valid = heroImages.filter(
        (img) => Boolean(img && (typeof img === "number" || img.uri || typeof img === "string"))
      );
      if (valid.length > 0) return valid;
    }
    if (heroImage) {
      return [heroImage];
    }
    return [require("../../assets/images/heroimg.png")];
  }, [heroImages, heroImage]);

  // Construct circular list: append the first image to the end for seamless infinite forward looping
  const loopList = useMemo(() => {
    if (imageList.length <= 1) return imageList;
    return [...imageList, imageList[0]];
  }, [imageList]);

  // Entrance animations for headline & badges
  useEffect(() => {
    Animated.parallel([
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 400,
        delay: 100,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(titleTranslateY, {
        toValue: 0,
        duration: 400,
        delay: 100,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.parallel([
      Animated.timing(detailsOpacity, {
        toValue: 1,
        duration: 400,
        delay: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(detailsTranslateY, {
        toValue: 0,
        duration: 400,
        delay: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Continuous forward circular auto-scroll (Never rewinds backward)
  useEffect(() => {
    if (imageList.length <= 1) return;

    const interval = setInterval(() => {
      if (isDraggingRef.current) return;

      const next = currentIndexRef.current + 1;
      currentIndexRef.current = next;

      scrollViewRef.current?.scrollTo({
        x: next * HERO_IMAGE_WIDTH,
        animated: true,
      });

      // If we just scrolled forward into the cloned first image at the end
      if (next === imageList.length) {
        if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
        resetTimeoutRef.current = setTimeout(() => {
          // Silently jump to the real 0 offset (instant, invisible to the user)
          scrollViewRef.current?.scrollTo({
            x: 0,
            animated: false,
          });
          currentIndexRef.current = 0;
        }, 450);
      }
    }, 3500);

    return () => {
      clearInterval(interval);
      if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
    };
  }, [imageList.length]);

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    isDraggingRef.current = false;
    const offsetX = e.nativeEvent.contentOffset.x;
    let idx = Math.round(offsetX / HERO_IMAGE_WIDTH);

    if (idx >= imageList.length) {
      scrollViewRef.current?.scrollTo({ x: 0, animated: false });
      idx = 0;
    }
    currentIndexRef.current = idx;
  };

  return (
    <View style={styles.container}>
      {/* Left text content */}
      <View style={styles.content}>
        <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleTranslateY }] }}>
          <Text style={styles.headline}>
            Clean Home,{"\n"}Beautiful Home.
          </Text>
        </Animated.View>

        <Animated.View style={[{ opacity: detailsOpacity, transform: [{ translateY: detailsTranslateY }] }]}>
          <View style={styles.badges}>
            <View style={styles.badge}>
              <Ionicons name="star" size={12} color="#111111" />
              <Text style={styles.badgeText}>4.8 Rating</Text>
            </View>
            <View style={styles.badge}>
              <Ionicons name="shield-checkmark" size={13} color="#111111" />
              <Text style={styles.badgeText}>Verified Pros</Text>
            </View>
            <View style={styles.badge}>
              <Ionicons name="flash" size={13} color="#111111" />
              <Text style={styles.badgeText}>Reliable Service</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      {/* Right character circular carousel (Separate horizontal cells prevent overlap) */}
      <View style={styles.carouselContainer} pointerEvents="box-none">
        {imageList.length === 1 ? (
          <View style={styles.singleImageCell}>
            <Image
              source={imageList[0]}
              contentFit="contain"
              style={styles.heroImage}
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
            snapToInterval={HERO_IMAGE_WIDTH}
            snapToAlignment="center"
            onScrollBeginDrag={() => {
              isDraggingRef.current = true;
            }}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
          >
            {loopList.map((imgItem, idx) => (
              <View key={idx} style={styles.imageCell}>
                <Image
                  source={imgItem}
                  contentFit="contain"
                  style={styles.heroImage}
                  cachePolicy="memory-disk"
                />
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 142,
    backgroundColor: "#FFC928",
    position: "relative",
    zIndex: 1,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: "visible",
  },
  content: {
    paddingLeft: 18,
    paddingTop: 4,
    paddingBottom: 6,
    zIndex: 2,
    width: width * 0.56,
    justifyContent: "center",
    height: "100%",
  },
  headline: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 6,
    letterSpacing: -0.3,
    fontFamily: "Helvetica Neue",
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 0,
    gap: 5,
    flexWrap: "wrap",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3.5,
    backgroundColor: "rgba(255,255,255,0.3)",
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 8.5,
    fontWeight: "700",
    color: "#111111",
  },
  carouselContainer: {
    position: "absolute",
    right: -4,
    bottom: -6,
    width: HERO_IMAGE_WIDTH,
    height: 178,
    zIndex: 10,
    overflow: "hidden",
  },
  scrollView: {
    width: HERO_IMAGE_WIDTH,
    height: 178,
  },
  scrollContent: {
    alignItems: "flex-end",
  },
  singleImageCell: {
    width: HERO_IMAGE_WIDTH,
    height: 178,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  imageCell: {
    width: HERO_IMAGE_WIDTH,
    height: 178,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
});
