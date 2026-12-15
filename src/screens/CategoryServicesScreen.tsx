import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "../context/ThemeContext";
import { useBottomNavPadding } from "../hooks/useBottomNavPadding";
import {
  getCustomerServices,
  getFlashHelpCatalogue,
} from "../lib/customerApi";
import { RootStackParamList } from "../navigation/AppNavigator";
import { COLORS } from "../theme/colors";
import { Service } from "../types/service";
import { FLASH_HELP_OUTSIDE_AREA_MESSAGE } from "../utils/flashHelpUtils";

const DEFAULT_CATEGORY_BANNER = require("../../assets/images/category-banner.png");

const formatPrice = (value: string | number) => {
  const str = String(value);
  return str.startsWith("₹") ? str : `₹${str}`;
};

type Props = {
  route: RouteProp<RootStackParamList, "CategoryServices">;
};

export default function CategoryServicesScreen({ route }: Props) {
  const {
    mainCategoryName,
    mainCategoryId,
    subCategories,
    isFlashHelp = false,
    flashHelpHub = null,
    flashHelpAvailable = true,
    customerLocation = null,
  } = route.params;
  const isFlashHelpDisabled = Boolean(isFlashHelp && flashHelpAvailable === false);
  const { theme } = useTheme();
  const bottomNavPadding = useBottomNavPadding();
  const navigation = useNavigation<any>();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [failedBannerUrl, setFailedBannerUrl] = useState<string | null>(null);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setFailedBannerUrl(null);

    console.log(
      "[CUSTOMER FASTAPI] CategoryServices opened:",
      mainCategoryId
    );

    try {
      const data = isFlashHelp
        ? (await getFlashHelpCatalogue()).services.filter(
            (s) => !mainCategoryId || s.main_category_id === mainCategoryId,
          )
        : await getCustomerServices({
            main_category_id: mainCategoryId,
          });

      console.log(
        "[CUSTOMER FASTAPI] Category services received:",
        data.length
      );

      setServices(data);
    } catch (error) {
      console.error(
        "[CUSTOMER FASTAPI] Category services request failed:",
        error
      );
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [mainCategoryId, isFlashHelp]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const selectedCategoryTitle = useMemo(() => {
    if (subCategories?.length === 1 && subCategories[0]?.label) {
      return subCategories[0].label;
    }
    return mainCategoryName;
  }, [subCategories, mainCategoryName]);

  // Match dynamic service_type_banner_url by both main_category_id and service_type
  const dynamicBannerUrl = useMemo(() => {
    if (mainCategoryId && subCategories?.length) {
      for (const sub of subCategories) {
        if (!sub?.value) continue;

        const matchedService = services.find(
          (s) =>
            s.main_category_id === mainCategoryId &&
            s.service_type === sub.value &&
            typeof s.service_type_banner_url === "string" &&
            s.service_type_banner_url.trim().length > 0,
        );

        if (matchedService?.service_type_banner_url) {
          return matchedService.service_type_banner_url.trim();
        }
      }
    }

    const fallbackParamUrl =
      (route.params as any)?.bannerUrl ?? subCategories?.[0]?.banner_url;
    if (
      typeof fallbackParamUrl === "string" &&
      fallbackParamUrl.trim().length > 0
    ) {
      return fallbackParamUrl.trim();
    }

    return null;
  }, [services, mainCategoryId, subCategories, route.params]);

  const shouldUseRemoteBanner =
    Boolean(dynamicBannerUrl) && failedBannerUrl !== dynamicBannerUrl;

  const bannerSubtitle =
    (route.params as any)?.bannerSubtitle ||
    subCategories?.[0]?.banner_subtitle ||
    "Fresh, Spotless &\nHygienic Always";

  // Group services by subcategory (with optional UI search filtering)
  const groupedServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return subCategories
      .map((cat: any) => ({
        title: cat.label,
        value: cat.value,
        data: services.filter((s) => {
          if (s.service_type !== cat.value) return false;
          if (!query) return true;
          return (s.title ?? "").toLowerCase().includes(query);
        }),
      }))
      .filter((group) => group.data.length > 0);
  }, [subCategories, services, searchQuery]);

  const handleToggleSearch = () => {
    if (searchVisible) {
      setSearchVisible(false);
      setSearchQuery("");
    } else {
      setSearchVisible(true);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.headerIconBtn,
            pressed && styles.headerIconBtnPressed,
          ]}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={23} color="#111827" />
        </Pressable>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {selectedCategoryTitle}
        </Text>

        <Pressable
          onPress={handleToggleSearch}
          style={({ pressed }) => [
            styles.headerIconBtn,
            styles.headerRightBtn,
            pressed && styles.headerIconBtnPressed,
          ]}
          hitSlop={8}
        >
          <Ionicons
            name={searchVisible ? "close" : "search-outline"}
            size={22}
            color="#111827"
          />
        </Pressable>
      </View>

      {/* Inline Search Bar (toggled from header search icon) */}
      {searchVisible && (
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color="#6B7280" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={`Search ${selectedCategoryTitle.toLowerCase()}...`}
              placeholderTextColor="#9CA3AF"
              style={styles.searchInput}
              autoFocus
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, bottomNavPadding]}
      >
        {/* Category Banner */}
        <View style={styles.bannerContainer}>
          {shouldUseRemoteBanner ? (
            <Image
              key={dynamicBannerUrl!}
              source={{ uri: dynamicBannerUrl! }}
              style={styles.bannerImage}
              contentFit="cover"
              onError={() => {
                if (dynamicBannerUrl) {
                  setFailedBannerUrl(dynamicBannerUrl);
                }
              }}
            />
          ) : loading && services.length === 0 ? (
            <ActivityIndicator
              size="small"
              color="#111827"
              style={{ alignSelf: "center" }}
            />
          ) : (
            <>
              <Image
                key="default-category-banner"
                source={DEFAULT_CATEGORY_BANNER}
                style={styles.bannerImage}
                contentFit="cover"
              />
              <LinearGradient
                colors={[
                  "rgba(244, 196, 48, 0.88)",
                  "rgba(244, 196, 48, 0.45)",
                  "rgba(244, 196, 48, 0.0)",
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 0.68, y: 0.5 }}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={styles.bannerTextContainer}>
                <Text style={styles.bannerTitle} numberOfLines={2}>
                  {selectedCategoryTitle}
                </Text>
                <Text style={styles.bannerSubtitle}>{bannerSubtitle}</Text>
                <Svg
                  width={116}
                  height={10}
                  viewBox="0 0 116 10"
                  style={styles.bannerAccentSvg}
                >
                  <Path
                    d="M0,7 C32,2 68,2 116,5 C74,7.5 34,8.5 0,9 Z"
                    fill="#FFFFFF"
                    opacity={0.92}
                  />
                </Svg>
              </View>
            </>
          )}
        </View>

        {/* Loading / Empty / Grouped Services */}
        {isFlashHelpDisabled && (
          <View
            style={{
              marginTop: 14,
              backgroundColor: "#FFF8DB",
              borderColor: "#FFC928",
              borderWidth: 1.5,
              borderRadius: 12,
              padding: 12,
            }}
          >
            <Text style={{ color: "#111827", fontSize: 13, fontWeight: "700" }}>
              {FLASH_HELP_OUTSIDE_AREA_MESSAGE}
            </Text>
          </View>
        )}
        {loading && services.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : groupedServices.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={44} color="#9CA3AF" />
            <Text style={styles.emptyText}>
              No services found in this category.
            </Text>
          </View>
        ) : (
          groupedServices.map((group, index) => (
            <View
              key={group.value}
              style={[styles.groupContainer, index > 0 && styles.groupSpacing]}
            >
              {/* Section Heading */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  Our {group.title} Services
                </Text>
                <View style={styles.accentLine} />
              </View>

              {/* Horizontal Service Cards */}
              <View style={styles.cardsList}>
                {group.data.map((service: Service) => {
                  const hasOriginalPrice =
                    Boolean(service.original_price) &&
                    Number(String(service.original_price).replace(/[^\d.]/g, "")) > 0;

                  return (
                    <Pressable
                      key={service.id}
                      disabled={isFlashHelpDisabled}
                      onPress={() =>
                        navigation.navigate("ServiceDetail", {
                          service,
                          isFlashHelp,
                          flashHelpHub,
                          flashHelpAvailable,
                          customerLocation,
                        })
                      }
                      style={({ pressed }) => [
                        styles.serviceCard,
                        isFlashHelpDisabled && { opacity: 0.6 },
                        pressed && !isFlashHelpDisabled && styles.serviceCardPressed,
                      ]}
                    >
                      {/* Left: Service Image */}
                      <View style={styles.serviceImageWrapper}>
                        <Image
                          source={{ uri: service.image }}
                          style={styles.serviceImage}
                          contentFit="cover"
                          transition={200}
                          cachePolicy="memory-disk"
                        />
                      </View>

                      {/* Middle: Service Name, Duration, Pricing */}
                      <View style={styles.serviceDetails}>
                        <Text
                          style={styles.serviceTitle}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {service.title}
                        </Text>

                        <View style={styles.durationRow}>
                          <Ionicons
                            name="time-outline"
                            size={14}
                            color="#6B7280"
                          />
                          <Text style={styles.durationText} numberOfLines={1}>
                            {service.duration}
                          </Text>
                        </View>

                        <View style={styles.priceRow}>
                          <Text style={styles.currentPrice}>
                            {formatPrice(service.price)}
                          </Text>
                          {hasOriginalPrice && (
                            <Text style={styles.originalPrice}>
                              {formatPrice(service.original_price!)}
                            </Text>
                          )}
                        </View>
                      </View>

                      {/* Right: Yellow Pill View Button */}
                      <View style={styles.viewButton}>
                        <Text style={styles.viewButtonText}>View</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    height: 54,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  headerRightBtn: {
    alignItems: "flex-end",
  },
  headerIconBtnPressed: {
    opacity: 0.6,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    marginHorizontal: 8,
  },
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: "#FFFFFF",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    paddingVertical: 0,
  },
  scrollContent: {
    paddingTop: 6,
    paddingHorizontal: 16,
  },
  bannerContainer: {
    width: "100%",
    aspectRatio: 1.92,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: COLORS.saffron,
    borderWidth: 1,
    borderColor: "rgba(244, 196, 48, 0.35)",
    justifyContent: "center",
  },
  bannerImage: {
    ...StyleSheet.absoluteFillObject,
  },
  bannerTextContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    maxWidth: "60%",
    justifyContent: "center",
  },
  bannerTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  bannerSubtitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1F2937",
    lineHeight: 18,
    marginTop: 6,
  },
  bannerAccentSvg: {
    marginTop: 10,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    paddingVertical: 56,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
  },
  groupContainer: {
    width: "100%",
    marginTop: 22,
  },
  groupSpacing: {
    marginTop: 28,
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.2,
  },
  accentLine: {
    height: 3.5,
    width: 48,
    borderRadius: 2,
    backgroundColor: COLORS.saffron,
    marginTop: 6,
  },
  cardsList: {
    gap: 12,
  },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EFEFEF",
    padding: 10,
    minHeight: 112,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  serviceCardPressed: {
    backgroundColor: "#FFFDF5",
    borderColor: COLORS.saffron,
  },
  serviceImageWrapper: {
    width: 96,
    height: 92,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    overflow: "hidden",
    flexShrink: 0,
  },
  serviceImage: {
    width: "100%",
    height: "100%",
  },
  serviceDetails: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
    justifyContent: "center",
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    lineHeight: 20,
  },
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 5,
  },
  durationText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#6B7280",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  currentPrice: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },
  originalPrice: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#9CA3AF",
    textDecorationLine: "line-through",
  },
  viewButton: {
    backgroundColor: COLORS.saffron,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  viewButtonText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#111827",
  },
});
