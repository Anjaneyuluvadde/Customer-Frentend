import React, { useEffect, useState } from "react";
import {
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - 32;
const CARD_HEIGHT = Math.round(CARD_WIDTH * 0.45);
const GAP = 12;

export interface ServiceBannerItem {
  id: string;
  title?: string | null;
  image_url: string;
  category_id?: string | null;
  service_type: string;
  display_order?: number;
  is_active?: boolean;
}

interface ServiceBannerSliderProps {
  onBannerPress?: (banner: ServiceBannerItem) => void;
}

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  "";

export default function ServiceBannerSlider({
  onBannerPress,
}: ServiceBannerSliderProps) {
  const [banners, setBanners] = useState<ServiceBannerItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;
    const loadBanners = async () => {
      if (!API_BASE_URL) return;
      try {
        const res = await fetch(`${API_BASE_URL.replace(/\/$/, "")}/api/v1/service-banners`);
        if (!res.ok) return;
        const json = await res.json();
        const rows = Array.isArray(json)
          ? json
          : Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json?.items)
              ? json.items
              : [];
        if (active) setBanners(rows);
      } catch (err) {
        console.log("[ServiceBannerSlider] fetch error:", err);
      }
    };
    loadBanners();
    return () => {
      active = false;
    };
  }, []);

  if (!banners.length) return null;

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / (CARD_WIDTH + GAP));
    if (idx >= 0 && idx < banners.length && idx !== activeIndex) {
      setActiveIndex(idx);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        pagingEnabled
        snapToInterval={CARD_WIDTH + GAP}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {banners.map((banner) => (
          <TouchableOpacity
            key={banner.id}
            activeOpacity={0.9}
            onPress={() => onBannerPress && onBannerPress(banner)}
            style={styles.card}
          >
            <Image
              source={{ uri: banner.image_url }}
              style={styles.image}
              resizeMode="cover"
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {banners.length > 1 && (
        <View style={styles.dotsRow}>
          {banners.map((b, i) => (
            <View
              key={b.id}
              style={[
                styles.dot,
                i === activeIndex ? styles.activeDot : styles.inactiveDot,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    marginBottom: 8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: GAP,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#f1f5f9",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  activeDot: {
    width: 18,
    backgroundColor: "#0f172a",
  },
  inactiveDot: {
    width: 6,
    backgroundColor: "#cbd5e1",
  },
});
