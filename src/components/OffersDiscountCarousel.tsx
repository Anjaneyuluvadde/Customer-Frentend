import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Modal,
  Clipboard,
} from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = Math.round(SCREEN_WIDTH * 0.84);
const CARD_HEIGHT = Math.round(CARD_WIDTH * 0.5);

export interface OfferBannerItem {
  id: string;
  title?: string | null;
  image_url: string;
  coupon_code?: string | null;
  category_id?: string | null;
  service_id?: string | null;
  display_order?: number;
  expires_at?: string | null;
  is_active?: boolean;
}

interface OffersDiscountCarouselProps {
  textColor?: string;
  onPressBanner?: (banner: OfferBannerItem) => void;
}

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  "";

export default function OffersDiscountCarousel({
  textColor = "#111827",
  onPressBanner,
}: OffersDiscountCarouselProps) {
  const [banners, setBanners] = useState<OfferBannerItem[]>([]);
  const [selectedBanner, setSelectedBanner] = useState<OfferBannerItem | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const loadBanners = async () => {
      if (!API_BASE_URL) return;
      try {
        const res = await fetch(`${API_BASE_URL.replace(/\/$/, "")}/api/v1/offer-banners`);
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
        console.log("[OffersDiscountCarousel] fetch error:", err);
      }
    };
    loadBanners();
    return () => {
      active = false;
    };
  }, []);

  if (!banners.length) return null;

  const handlePress = (banner: OfferBannerItem) => {
    if (onPressBanner) {
      onPressBanner(banner);
      return;
    }
    if (banner.coupon_code) {
      setCopied(false);
      setSelectedBanner(banner);
    }
  };

  const handleCopyCode = () => {
    if (!selectedBanner?.coupon_code) return;
    Clipboard.setString(selectedBanner.coupon_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.heading, { color: textColor }]}>
        Offers And Discount
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + 12}
        contentContainerStyle={styles.scrollContent}
      >
        {banners.map((banner) => (
          <TouchableOpacity
            key={banner.id}
            activeOpacity={0.9}
            onPress={() => handlePress(banner)}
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

      <Modal
        visible={!!selectedBanner}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBanner(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedBanner?.image_url ? (
              <Image
                source={{ uri: selectedBanner.image_url }}
                style={styles.modalImage}
                resizeMode="cover"
              />
            ) : null}

            <View style={styles.modalBody}>
              <Text style={styles.modalTitle}>
                {selectedBanner?.title || "Special Offer"}
              </Text>
              <Text style={styles.modalSubtitle}>
                Copy this coupon code and apply it at checkout to get your discount.
              </Text>

              <View style={styles.codeBox}>
                <Text style={styles.codeText}>
                  {selectedBanner?.coupon_code}
                </Text>
              </View>

              {selectedBanner?.expires_at ? (
                <Text style={styles.expiryText}>
                  Valid till: {String(selectedBanner.expires_at).slice(0, 10)}
                </Text>
              ) : null}

              <TouchableOpacity
                style={styles.copyBtn}
                activeOpacity={0.85}
                onPress={handleCopyCode}
              >
                <Text style={styles.copyBtnText}>
                  {copied ? "Copied!" : "Copy Coupon Code"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.closeBtn}
                activeOpacity={0.8}
                onPress={() => setSelectedBanner(null)}
              >
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 18,
    marginBottom: 8,
  },
  heading: {
    fontSize: 18,
    fontWeight: "800",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#ffffff",
    borderRadius: 18,
    overflow: "hidden",
  },
  modalImage: {
    width: "100%",
    height: 150,
  },
  modalBody: {
    padding: 18,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 14,
  },
  codeBox: {
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#f59e0b",
    backgroundColor: "#fffbeb",
    alignItems: "center",
    marginBottom: 8,
  },
  codeText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#92400e",
    letterSpacing: 1.2,
  },
  expiryText: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 12,
  },
  copyBtn: {
    width: "100%",
    backgroundColor: "#F4C430",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  copyBtnText: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
  },
  closeBtn: {
    paddingVertical: 10,
    marginTop: 4,
  },
  closeBtnText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "600",
  },
});
