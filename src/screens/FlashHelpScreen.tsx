import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import FlashHelpComingSoonBoard from "../components/FlashHelpComingSoonBoard";
import { useBookingCart } from "../context/BookingCartContext";
import { useTheme } from "../context/ThemeContext";
import { useAuthGuard } from "../hooks/useAuthGuard";
import { useBottomNavPadding } from "../hooks/useBottomNavPadding";
import {
  checkFlashHelpAvailability,
  getFlashHelpCatalogue,
} from "../lib/customerApi";
import type { RootStackParamList } from "../navigation/AppNavigator";
import type {
  FlashHelpAvailability,
  FlashHelpCatalogue,
  FlashHelpCoordinates,
  FlashHelpLocationStatus,
  Service,
} from "../types/service";
import {
  FLASH_HELP_OUTSIDE_AREA_MESSAGE,
  canBookFlashHelp,
  classifyFlashHelpAvailabilityResponse,
  getFlashHelpPopupData,
} from "../utils/flashHelpUtils";

type Props = {
  route: RouteProp<RootStackParamList, "FlashHelp">;
};

const EMPTY_CATALOGUE: FlashHelpCatalogue = {
  categories: [],
  service_types: [],
  services: [],
};

const formatPrice = (value: string | number) => {
  const str = String(value);
  return str.startsWith("₹") ? str : `₹${str}`;
};

export default function FlashHelpScreen({ route }: Props) {
  const {
    mainCategory,
    initialCatalogue,
    initialLocationStatus,
    initialAvailability,
    initialCoords,
  } = route.params || {};

  const navigation = useNavigation<any>();
  const { theme } = useTheme();
  const bottomNavPadding = useBottomNavPadding();
  const { checkAuth } = useAuthGuard();
  const {
    addService: addServiceToBookingCart,
    setFlashHelpHub: setCartFlashHelpHub,
    setFlashHelpCoordinates: setCartFlashHelpCoordinates,
  } = useBookingCart();

  const [catalogue, setCatalogue] = useState<FlashHelpCatalogue>(
    initialCatalogue || EMPTY_CATALOGUE,
  );
  const [locationStatus, setLocationStatus] = useState<FlashHelpLocationStatus>(
    initialLocationStatus || "checking",
  );
  const [availability, setAvailability] =
    useState<FlashHelpAvailability | null>(initialAvailability ?? null);
  const [coords, setCoords] = useState<FlashHelpCoordinates | null>(
    initialCoords ?? null,
  );
  const [selectedServiceType, setSelectedServiceType] = useState<string>("ALL");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [loadingCatalogue, setLoadingCatalogue] = useState<boolean>(
    !initialCatalogue || initialCatalogue.services.length === 0,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchCatalogueData = useCallback(async () => {
    try {
      const nextCatalogue = await getFlashHelpCatalogue();
      setCatalogue(nextCatalogue);
    } catch (error) {
      console.error("[FLASH HELP SCREEN] Catalogue request failed:", error);
    } finally {
      setLoadingCatalogue(false);
    }
  }, []);

  const detectAndCheckLocation = useCallback(async () => {
    setLocationStatus("checking");
    try {
      const { status: existingStatus } =
        await Location.getForegroundPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status: reqStatus } =
          await Location.requestForegroundPermissionsAsync();
        finalStatus = reqStatus;
      }

      if (finalStatus !== "granted") {
        setAvailability(null);
        setCoords(null);
        setLocationStatus("permission_denied");
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setAvailability(null);
        setCoords(null);
        setLocationStatus("gps_error");
        return;
      }

      let detectedCoords: FlashHelpCoordinates | null = null;
      try {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        detectedCoords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      } catch (gpsErr) {
        console.warn("[FLASH HELP SCREEN] GPS location fetch failed:", gpsErr);
        setAvailability(null);
        setCoords(null);
        setLocationStatus("gps_error");
        return;
      }

      setCoords(detectedCoords);

      try {
        const nextAvailability = await checkFlashHelpAvailability(
          detectedCoords.latitude,
          detectedCoords.longitude,
        );
        setAvailability(nextAvailability);
        setLocationStatus(
          classifyFlashHelpAvailabilityResponse(nextAvailability),
        );
      } catch (apiErr) {
        console.error(
          "[FLASH HELP SCREEN] Availability check failed:",
          apiErr,
        );
        setAvailability(null);
        setLocationStatus("api_error");
      }
    } catch (err) {
      console.error(
        "[FLASH HELP SCREEN] Unexpected location detection error:",
        err,
      );
      setAvailability(null);
      setLocationStatus("gps_error");
    }
  }, []);

  useEffect(() => {
    if (!initialCatalogue || initialCatalogue.services.length === 0) {
      fetchCatalogueData();
    } else {
      setLoadingCatalogue(false);
    }

    if (
      !initialLocationStatus ||
      initialLocationStatus === "idle" ||
      initialLocationStatus === "checking"
    ) {
      detectAndCheckLocation();
    }
  }, [
    initialCatalogue,
    initialLocationStatus,
    fetchCatalogueData,
    detectAndCheckLocation,
  ]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchCatalogueData(), detectAndCheckLocation()]);
    setRefreshing(false);
  }, [fetchCatalogueData, detectAndCheckLocation]);

  const screenTitle = mainCategory?.name || "Flash Help";
  const screenSubtitle =
    canBookFlashHelp(locationStatus) && availability?.hub
      ? `Serving from ${availability.hub.building_name}`
      : "Quick help near your location";

  const flashHelpData = useMemo(
    () =>
      getFlashHelpPopupData(
        locationStatus,
        catalogue,
        availability,
        mainCategory?.id,
      ),
    [locationStatus, catalogue, availability, mainCategory?.id],
  );

  const filteredServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return flashHelpData.services.filter((svc) => {
      if (
        selectedServiceType !== "ALL" &&
        svc.service_type !== selectedServiceType
      ) {
        return false;
      }
      if (!query) return true;
      return (
        (svc.title ?? "").toLowerCase().includes(query) ||
        (svc.service_type ?? "").toLowerCase().includes(query)
      );
    });
  }, [flashHelpData.services, selectedServiceType, searchQuery]);

  // Clear selection if location becomes unavailable or service is filtered out
  useEffect(() => {
    if (!canBookFlashHelp(locationStatus)) {
      setSelectedService(null);
    }
  }, [locationStatus]);

  const handleToggleSearch = () => {
    if (searchVisible) {
      setSearchVisible(false);
      setSearchQuery("");
    } else {
      setSearchVisible(true);
    }
  };

  const handleContinue = useCallback(async () => {
    if (!canBookFlashHelp(locationStatus)) return;
    if (!selectedService || !availability?.hub) return;

    const isAuth = await checkAuth("schedule an appointment");
    if (!isAuth) return;

    const hub = availability.hub;
    const selectedPayload = {
      id: selectedService.id,
      title: selectedService.title,
      duration: selectedService.duration,
      price: selectedService.price,
      service_type: selectedService.service_type,
      original_price: selectedService.original_price ?? null,
      discount_percent: selectedService.discount_percent ?? null,
      discount_label: selectedService.discount_label ?? null,
      tax_percent: selectedService.tax_percent ?? null,
      image: selectedService.image || undefined,
      main_category_id: selectedService.main_category_id ?? null,
      is_addon: false,
      quantity: 1,
      is_flash_help: true,
      flash_help_hub_id: hub.id,
      flash_help_hub_name: hub.building_name,
    };

    setCartFlashHelpHub(hub);
    setCartFlashHelpCoordinates(coords);
    addServiceToBookingCart(selectedPayload);

    navigation.navigate("Booking", {
      services: [selectedPayload],
      flashHelpHub: hub,
      customerLocation: coords,
    });
  }, [
    locationStatus,
    selectedService,
    availability,
    coords,
    checkAuth,
    setCartFlashHelpHub,
    setCartFlashHelpCoordinates,
    addServiceToBookingCart,
    navigation,
  ]);

  const bookable = canBookFlashHelp(locationStatus);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Navigation Header */}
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

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {screenTitle}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {screenSubtitle}
          </Text>
        </View>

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

      {/* Inline Search Bar */}
      {searchVisible && (
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color="#6B7280" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={`Search ${screenTitle.toLowerCase()}...`}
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        contentContainerStyle={[styles.scrollContent, bottomNavPadding]}
      >
        {/* Location & Availability Status */}
        {locationStatus === "checking" && (
          <View style={styles.statusBox}>
            <ActivityIndicator size="small" color="#111827" />
            <Text style={styles.statusText}>
              Checking Flash Help availability near your location...
            </Text>
          </View>
        )}

        <FlashHelpComingSoonBoard
          status={locationStatus}
          message={FLASH_HELP_OUTSIDE_AREA_MESSAGE}
          onRetryLocation={detectAndCheckLocation}
          onOpenLocationSettings={() => {
            Linking.openSettings().catch(() => {
              detectAndCheckLocation();
            });
          }}
        />

        {locationStatus === "available" && availability?.hub && (
          <View style={styles.activeHubBox}>
            <Ionicons name="checkmark-circle" size={20} color="#15803D" />
            <View style={{ flex: 1 }}>
              <Text style={styles.activeHubTitle}>
                Available at {availability.hub.building_name}
              </Text>
              <Text style={styles.activeHubMeta}>
                {Math.round(availability.hub.distance_meters)}m away • Within{" "}
                {availability.hub.radius_meters}m radius
              </Text>
            </View>
          </View>
        )}

        {/* Service Type Filter Pills */}
        {flashHelpData.serviceTypes.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.typeChipsRow}
          >
            <Pressable
              onPress={() => setSelectedServiceType("ALL")}
              style={[
                styles.typeChip,
                selectedServiceType === "ALL" && styles.typeChipActive,
              ]}
            >
              <Text
                style={[
                  styles.typeChipText,
                  selectedServiceType === "ALL" && styles.typeChipTextActive,
                ]}
              >
                All Services
              </Text>
            </Pressable>
            {flashHelpData.serviceTypes.map((st) => {
              const isActiveType = selectedServiceType === st.value;
              return (
                <Pressable
                  key={st.value}
                  onPress={() => setSelectedServiceType(st.value)}
                  style={[
                    styles.typeChip,
                    isActiveType && styles.typeChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      isActiveType && styles.typeChipTextActive,
                    ]}
                  >
                    {st.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Services List */}
        {loadingCatalogue && filteredServices.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : filteredServices.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="flash-outline" size={44} color="#9CA3AF" />
            <Text style={styles.emptyText}>
              No Flash Help services available.
            </Text>
          </View>
        ) : (
          <View style={styles.servicesList}>
            {filteredServices.map((svc) => {
              const isSelected = bookable && selectedService?.id === svc.id;
              const hasOriginal =
                Boolean(svc.original_price) &&
                Number(String(svc.original_price).replace(/[^\d.]/g, "")) >
                  Number(String(svc.price).replace(/[^\d.]/g, ""));

              return (
                <Pressable
                  key={svc.id}
                  disabled={!bookable}
                  onPress={() => {
                    if (!bookable) return;
                    setSelectedService((prev) =>
                      prev?.id === svc.id ? null : svc,
                    );
                  }}
                  style={[
                    styles.serviceCard,
                    isSelected && styles.serviceCardSelected,
                    !bookable && styles.serviceCardDisabled,
                  ]}
                >
                  <View style={styles.serviceThumbWrap}>
                    {svc.image ? (
                      <Image
                        source={{ uri: svc.image }}
                        style={styles.serviceThumb}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    ) : (
                      <Ionicons name="flash" size={24} color="#FFC928" />
                    )}
                  </View>

                  <View style={styles.serviceInfo}>
                    {!!svc.service_type && (
                      <Text style={styles.serviceTypeLabel} numberOfLines={1}>
                        {svc.service_type}
                      </Text>
                    )}
                    <Text style={styles.serviceTitle} numberOfLines={2}>
                      {svc.title}
                    </Text>
                    <View style={styles.serviceMetaRow}>
                      <Ionicons
                        name="time-outline"
                        size={13}
                        color="#6B7280"
                      />
                      <Text style={styles.serviceDuration}>
                        {svc.duration} mins
                      </Text>
                      <Text style={styles.servicePrice}>
                        {formatPrice(svc.price)}
                      </Text>
                      {hasOriginal && (
                        <Text style={styles.serviceOriginalPrice}>
                          {formatPrice(svc.original_price!)}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.serviceActions}>
                    <Pressable
                      disabled={!bookable}
                      onPress={() => {
                        if (!bookable) return;
                        navigation.navigate("ServiceDetail", {
                          service: { ...svc },
                          isFlashHelp: true,
                          flashHelpHub: availability?.hub,
                          flashHelpAvailable: true,
                          customerLocation: coords,
                        });
                      }}
                      style={[
                        styles.viewBtn,
                        !bookable && styles.btnDisabled,
                      ]}
                    >
                      <Text
                        style={[
                          styles.viewBtnText,
                          !bookable && styles.btnTextDisabled,
                        ]}
                      >
                        View
                      </Text>
                    </Pressable>

                    <View
                      style={[
                        styles.selectCircle,
                        isSelected && styles.selectCircleActive,
                        !bookable && styles.selectCircleDisabled,
                      ]}
                    >
                      {isSelected && (
                        <Ionicons name="checkmark" size={14} color="#111827" />
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Continue / Book Action Button */}
        <Pressable
          disabled={!bookable || !selectedService}
          onPress={handleContinue}
          style={[
            styles.continueBtn,
            (!bookable || !selectedService) && styles.continueBtnDisabled,
          ]}
        >
          <Text
            style={[
              styles.continueBtnText,
              (!bookable || !selectedService) &&
                styles.continueBtnTextDisabled,
            ]}
          >
            {!bookable
              ? "Booking Unavailable in Your Area"
              : selectedService
                ? `Continue with ${selectedService.title}`
                : "Select a Service to Continue"}
          </Text>
        </Pressable>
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
    height: 58,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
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
  headerCenter: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#6B7280",
    marginTop: 1,
  },
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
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
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF9C3",
    borderColor: "#FDE047",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  statusText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: "#111827",
  },
  activeHubBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  activeHubTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#14532D",
  },
  activeHubMeta: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#166534",
    marginTop: 1,
  },
  typeChipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  typeChipActive: {
    backgroundColor: "#111827",
    borderColor: "#111827",
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  typeChipTextActive: {
    color: "#FFC928",
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    color: "#6B7280",
    textAlign: "center",
    fontSize: 14,
    fontWeight: "500",
  },
  servicesList: {
    gap: 10,
  },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: "#E5E7EB",
    padding: 12,
    gap: 12,
  },
  serviceCardSelected: {
    borderColor: "#FFC928",
    backgroundColor: "#FFFDF2",
  },
  serviceCardDisabled: {
    opacity: 0.62,
    backgroundColor: "#F9FAFB",
  },
  serviceThumbWrap: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#111827",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  serviceThumb: {
    width: "100%",
    height: "100%",
  },
  serviceInfo: {
    flex: 1,
    minWidth: 0,
  },
  serviceTypeLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#B45309",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  serviceTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#111827",
    lineHeight: 19,
  },
  serviceMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 5,
  },
  serviceDuration: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
    marginLeft: 4,
  },
  serviceOriginalPrice: {
    fontSize: 12,
    color: "#9CA3AF",
    textDecorationLine: "line-through",
  },
  serviceActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  viewBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  btnDisabled: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
  },
  viewBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
  },
  btnTextDisabled: {
    color: "#9CA3AF",
  },
  selectCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  selectCircleActive: {
    borderColor: "#111827",
    backgroundColor: "#FFC928",
  },
  selectCircleDisabled: {
    borderColor: "#E5E7EB",
    backgroundColor: "#F3F4F6",
  },
  continueBtn: {
    marginTop: 4,
    backgroundColor: "#FFC928",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  continueBtnDisabled: {
    backgroundColor: "#E5E7EB",
  },
  continueBtnText: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#111827",
  },
  continueBtnTextDisabled: {
    color: "#9CA3AF",
  },
});
