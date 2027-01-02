// import { Ionicons } from "@expo/vector-icons";
// import { useFocusEffect, useIsFocused } from "@react-navigation/native";
// import { Image } from "expo-image";
// import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import {
//   ActivityIndicator,
//   Clipboard,
//   Dimensions,
//   FlatList,
//   ImageSourcePropType,
//   InteractionManager,
//   Modal,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View
// } from "react-native";
// import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

// import AnimatedGradientBorder from "../components/AnimatedGradientBorder";

// import Header from "../components/Header";
// import HomeHero from "../components/HomeHero";
// import PromotionalBannerSlider, { PromotionalBanner } from "../components/PromotionalBannerSlider";
// import ServiceCard from "../components/ServiceCard";
// import WhyChooseUs from "../components/WhyChooseUs";
// import { useLanguage } from "../context/LanguageContext";
// import { useTheme } from "../context/ThemeContext"; // @ts-ignore
// import { useBottomNavPadding } from "../hooks/useBottomNavPadding";
// import { useNotification } from "../hooks/useNotification";
// import { supabase, SUPABASE_URL } from "../lib/supabase";
// import LocationService from '../services/LocationService';
// import { COLORS } from "../theme/colors";
// import { MainCategory, Service } from "../types/service";
// import { clearClaimedOffer, getClaimedOffer, setClaimedOffer } from "../utils/priceUtils";

// const { width, height } = Dimensions.get("window");
// const SLIDER_HEIGHT = height * 0.25; // Increased height to reduce empty space

// // ✅ Fuzzy Search Helper (Levenshtein Distance)
// const getLevenshteinDistance = (a: string, b: string) => {
//   const matrix: number[][] = [];

//   for (let i = 0; i <= b.length; i++) {
//     matrix[i] = [i];
//   }
//   for (let j = 0; j <= a.length; j++) {
//     matrix[0][j] = j;
//   }

//   for (let i = 1; i <= b.length; i++) {
//     for (let j = 1; j <= a.length; j++) {
//       if (b.charAt(i - 1) === a.charAt(j - 1)) {
//         matrix[i][j] = matrix[i - 1][j - 1];
//       } else {
//         matrix[i][j] = Math.min(
//           matrix[i - 1][j - 1] + 1,
//           matrix[i][j - 1] + 1,
//           matrix[i - 1][j] + 1
//         );
//       }
//     }
//   }

//   return matrix[b.length][a.length];
// };

// // ✅ Module-level flag: only show popup once per app session
// let hasShownPopupThisSession = false;

// export default function HomeScreen({ navigation }: any) {
//   const { t } = useLanguage();
//   const { theme } = useTheme();
//   const [services, setServices] = useState<Service[]>([]);
//   const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
//   const [activeMainCategory, setActiveMainCategory] = useState<string | null>(null);
//   const [activeCategory, setActiveCategory] = useState("ALL");
//   const [measuredHeights, setMeasuredHeights] = useState<{ [key: string]: number }>({});
//   const [searchText, setSearchText] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const insets = useSafeAreaInsets();
//   const bottomNavPadding = useBottomNavPadding();

//   // ✅ Hero banners state
//   const [heroBanners, setHeroBanners] = useState<ImageSourcePropType[]>([]);
//   const [promotionalBanners, setPromotionalBanners] = useState<PromotionalBanner[]>([]);

//   // ✅ Refs
//   const sliderRef = useRef<FlatList>(null);
//   const pagerRef = useRef<FlatList>(null);
//   const scrollRef = useRef<ScrollView>(null); // Main ScrollView ref
//   const isProgrammaticScroll = useRef(false);
//   const [showGoUp, setShowGoUp] = useState(false);
//   const popupSliderRef = useRef<FlatList>(null);

//   const [currentSlide, setCurrentSlide] = useState(0);
//   const [isUserSwiping, setIsUserSwiping] = useState(false);
//   const [servicesY, setServicesY] = useState(0); // Store Y position of services section

//   // ✅ Popup state
//   const POPUP_WIDTH = Math.min(width - 48, 360);
//   const [popupType, setPopupType] = useState<"APP_POPUP" | "OFFERS" | null>(null);
//   const [appPopups, setAppPopups] = useState<{ title: string; description: string | null; image_url: string | null }[]>([]);
//   const [popupIndex, setPopupIndex] = useState(0);
//   const [activeOffers, setActiveOffers] = useState<{ service_type: string; title: string; offer_percentage: number; description: string | null }[]>([]);
//   const [showPopup, setShowPopup] = useState(false);
//   const { showToast } = useNotification();

//   // ✅ Welcome Reward Popup state
//   const [showWelcomePopup, setShowWelcomePopup] = useState(false);
//   const [welcomeCoupon, setWelcomeCoupon] = useState("");

//   // ✅ Signup 40% OFF Offer Popup state
//   const [showSignupOfferPopup, setShowSignupOfferPopup] = useState(false);
//   const [signupOfferInfo, setSignupOfferInfo] = useState<{ title: string; id?: string } | null>(null);

//   // ✅ Promo Banner state
//   const [activePromoBanner, setActivePromoBanner] = useState<PromotionalBanner | null>(null);
//   const [loadingPromoServices, setLoadingPromoServices] = useState(false);
//   const [showServiceSelectModal, setShowServiceSelectModal] = useState(false);
//   const [selectedPromoServiceId, setSelectedPromoServiceId] = useState<string | null>(null);
//   const [promoBannerServices, setPromoBannerServices] = useState<any[]>([]);

//   const checkWelcomeReward = useCallback(async () => {
//     try {
//       // Safely get the session without forcing a stressful backend refresh
//       const { data: { session }, error: refreshError } = await supabase.auth.getSession();
//       if (refreshError) throw refreshError;

//       const user = session?.user;
//       console.log("🔍 Checking Welcome Reward metadata...");

//       if (user?.user_metadata?.show_welcome_reward && user?.user_metadata?.welcome_coupon_code) {
//         console.log("🎁 Welcome Reward detected!", user.user_metadata.welcome_coupon_code);
//         setWelcomeCoupon(user.user_metadata.welcome_coupon_code);

//         // Short delay to ensure other UI is ready
//         setTimeout(() => {
//           setShowWelcomePopup(true);
//         }, 1000);

//         // Update metadata to NOT show it again
//         await supabase.auth.updateUser({
//           data: { show_welcome_reward: false }
//         });
//       }
//     } catch (err) {
//       console.error("Error checking welcome reward:", err);
//     }
//   }, []);

//   const checkSignupOfferReward = useCallback(async () => {
//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       const user = session?.user;

//       const serviceTitle = user?.user_metadata?.signup_service_title;
//       const serviceId = user?.user_metadata?.signup_service_id;
//       const shouldShow = user?.user_metadata?.show_signup_offer_popup;

//       if (shouldShow && serviceTitle) {
//         setSignupOfferInfo({ title: serviceTitle, id: serviceId });

//         setTimeout(() => {
//           setShowSignupOfferPopup(true);
//         }, 800);

//         // Update metadata to NOT show it again on future visits
//         await supabase.auth.updateUser({
//           data: { show_signup_offer_popup: false }
//         });
//       }
//     } catch (err) {
//       console.error("Error checking signup offer reward:", err);
//     }
//   }, []);

//   const handleGoToSignupService = useCallback(async () => {
//     setShowSignupOfferPopup(false);
//     if (!signupOfferInfo) return;

//     // Search in loaded services list
//     let matchingSvc = services.find(
//       (s) =>
//         (signupOfferInfo.id && s.id === signupOfferInfo.id) ||
//         (signupOfferInfo.title && s.title?.toLowerCase().trim() === signupOfferInfo.title?.toLowerCase().trim())
//     );

//     // If not found in memory, query database directly
//     if (!matchingSvc) {
//       try {
//         let query = supabase.from("services").select("*");
//         if (signupOfferInfo.id) {
//           query = query.eq("id", signupOfferInfo.id);
//         } else if (signupOfferInfo.title) {
//           query = query.eq("title", signupOfferInfo.title);
//         }
//         const { data } = await query.maybeSingle();
//         if (data) matchingSvc = data;
//       } catch (e) {
//         console.log("Error querying service for signup offer:", e);
//       }
//     }

//     if (matchingSvc) {
//       navigation.navigate("ServiceDetail", { service: matchingSvc });
//     } else {
//       showToast("40% OFF discount saved! Browse services to select your booking.", "info");
//     }
//   }, [signupOfferInfo, services, navigation, showToast]);

//   // ✅ Category Sheet state
//   const [categorySheetVisible, setCategorySheetVisible] = useState(false);
//   const [selectedMainCategoryForSheet, setSelectedMainCategoryForSheet] = useState<MainCategory | null>(null);
//   const isFocused = useIsFocused();

//   const fetchServices = useCallback(async () => {
//     const { data, error } = await supabase.from("services").select("*");

//     if (error) {
//       console.log("Supabase error:", error);
//       return;
//     }

//     let serviceList = data || [];

//     // ✅ Fetch active offers
//     const { data: offersData } = await supabase
//       .from("offers")
//       .select("title, offer_percentage")
//       .eq("is_offer_enabled", true);

//     if (offersData && offersData.length > 0) {
//       serviceList = serviceList.map((svc: any) => {
//         const matchingOffer = offersData.find(
//           (o) => o.title.toLowerCase() === svc.title.toLowerCase()
//         );
//         if (matchingOffer && matchingOffer.offer_percentage > 0) {
//           return {
//             ...svc,
//             discount_label: `${matchingOffer.offer_percentage}% OFF`,
//             discount_percent: matchingOffer.offer_percentage,
//           };
//         }
//         return svc;
//       });
//     }

//     setServices(serviceList);
//   }, []);

//   const fetchMainCategories = useCallback(async () => {
//     const { data, error } = await supabase
//       .from("main_categories")
//       .select("*")
//       .order("sort_order", { ascending: true });

//     if (error) {
//       console.log("Main Categories error:", error);
//       return;
//     }
//     setMainCategories(data || []);
//     // Optional: Set the first one as active by default if you want
//     // if (data && data.length > 0) setActiveMainCategory(data[0].id);
//   }, []);

//   const handleBannerPress = useCallback(async (banner: PromotionalBanner) => {
//     console.log("[PROMO] Banner tapped");
//     console.log("[PROMO] Service scope:", banner.service_scope);

//     if (!banner.offer_percentage || banner.offer_percentage <= 0) {
//       return;
//     }

//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       if (session?.user) {
//         // Check for specific banner reuse
//         const { count: bannerCount } = await supabase
//           .from("bookings")
//           .select("id", { count: "exact", head: true })
//           .eq("user_id", session.user.id)
//           .eq("promotional_banner_id", banner.id)
//           .eq("payment_verified", true)
//           .ilike("payment_status", "paid");

//         if (bannerCount && bannerCount > 0) {
//           showToast("This offer has already been used.", "info");
//           return;
//         }

//         // Check for NEW_USER eligibility if banner is for new users
//         if (banner.customer_type === "new") {
//           const { count: totalPaidCount } = await supabase
//             .from("bookings")
//             .select("id", { count: "exact", head: true })
//             .eq("user_id", session.user.id)
//             .eq("payment_verified", true)
//             .ilike("payment_status", "paid");

//           if (totalPaidCount && totalPaidCount > 0) {
//             showToast("This offer is for new users only.", "info");
//             // If they have a stale NEW_USER claim locally, clear it since they are no longer eligible
//             const existing = await getClaimedOffer();
//             if (existing && existing.type === "NEW_USER") {
//               await clearClaimedOffer();
//             }
//             return;
//           }
//         }
//       }

//       const existingClaim = await getClaimedOffer();
//       console.log("[PROMO] Existing claimed offer:", existingClaim);

//       if (existingClaim) {
//         console.log("[COUPON STEP 8] Existing claim:", existingClaim);

//         if (existingClaim.bannerId === banner.id) {
//           // It's the same banner. Do not return early.
//           // Allow the flow to continue so the service selection modal opens.
//           console.log("[PROMO] Same banner already claimed locally, proceeding to service selection.");
//         } else if (existingClaim.type === "GENERIC_OFFER") {
//           // Preserve generic offers
//           showToast("An offer is already claimed.", "info");
//           return;
//         } else {
//           // Different banner or stale claim -> clear it to allow the new one
//           console.log("[COUPON STEP 8] Clearing different/stale claim to allow new banner.");
//           await clearClaimedOffer();
//         }
//       }

//       if (banner.service_scope === "selected") {
//         setActivePromoBanner(banner);
//         setLoadingPromoServices(true);
//         setShowServiceSelectModal(true);
//         setSelectedPromoServiceId(null);

//         console.log("[PROMO] Fetching services for banner:", banner.id);
//         const { data: svcRels } = await supabase
//           .from("promotional_banner_services")
//           .select("service_id")
//           .eq("banner_id", banner.id);

//         if (svcRels && svcRels.length > 0) {
//           const serviceIds = svcRels.map(r => r.service_id);
//           console.log("[PROMO] Promotional service IDs:", serviceIds);
//           const { data: svcData } = await supabase
//             .from("services")
//             .select("id, title")
//             .in("id", serviceIds);

//           if (svcData) {
//             console.log("[PROMO] Services displayed:", svcData);
//             setPromoBannerServices(svcData);
//           }
//         }
//         setLoadingPromoServices(false);
//       } else {
//         const claimType = banner.customer_type === "new" ? "NEW_USER" : "PROMOTIONAL_BANNER";
//         console.log("[COUPON STEP 8] Banner customer_type:", banner.customer_type);
//         console.log("[COUPON STEP 8] Claim type:", claimType);
//         console.log("[COUPON STEP 8] Offer percentage:", banner.offer_percentage);

//         const claimObject: any = {
//           type: claimType,
//           bannerId: banner.id,
//           offerPercentage: banner.offer_percentage,
//           claimedAt: new Date().toISOString(),
//         };
//         console.log("[PROMO] Final claim:", claimObject);
//         await setClaimedOffer(claimObject);
//         console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
//         console.log("[COUPON STEP 3] New user claim created:", claimObject);
//         console.log("[COUPON STEP 3] New claim type:", claimObject.type);
//         showToast(`Offer Claimed! ${banner.offer_percentage}% discount is ready for your booking.`, "success");
//       }
//     } catch (e) {
//       console.error("Error claiming banner offer:", e);
//       showToast("Failed to claim offer. Please try again.", "error");
//     }
//   }, [showToast]);

//   const handleSelectedServiceClaim = async () => {
//     if (!selectedPromoServiceId || !activePromoBanner) return;

//     const selectedSvc = promoBannerServices.find(s => s.id === selectedPromoServiceId);
//     if (!selectedSvc) return;

//     console.log("[PROMO] Selected service:", selectedSvc);

//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       if (session?.user) {
//         const { count } = await supabase
//           .from("bookings")
//           .select("*", { count: "exact", head: true })
//           .eq("user_id", session.user.id)
//           .eq("promotional_banner_id", activePromoBanner.id)
//           .eq("payment_status", "paid")
//           .eq("payment_verified", true);

//         if (count && count > 0) {
//           showToast("Offer already used.", "info");
//           setShowServiceSelectModal(false);
//           return;
//         }
//       }

//       console.log("[PROMO] Claiming selected service offer:", selectedSvc.title);
//       const claimType = activePromoBanner.customer_type === "new" ? "NEW_USER" : "PROMOTIONAL_BANNER";
//       console.log("[COUPON STEP 8] Banner customer_type:", activePromoBanner.customer_type);
//       console.log("[COUPON STEP 8] Claim type:", claimType);
//       console.log("[COUPON STEP 8] Offer percentage:", activePromoBanner.offer_percentage);

//       const claimObject: any = {
//         type: claimType,
//         bannerId: activePromoBanner.id,
//         serviceId: selectedSvc.id,
//         serviceTitle: selectedSvc.title,
//         offerPercentage: activePromoBanner.offer_percentage ?? 0,
//         claimedAt: new Date().toISOString(),
//       };

//       await setClaimedOffer(claimObject);
//       console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
//       console.log("[COUPON STEP 3] New user claim created:", claimObject);
//       console.log("[COUPON STEP 3] New claim type:", claimObject.type);

//       setShowServiceSelectModal(false);
//       console.log("[PROMO] Claim successful");
//       showToast(`Offer Claimed! ${activePromoBanner.offer_percentage}% discount is ready for your booking.`, "success");
//     } catch (e) {
//       console.error("Error claiming selected service offer:", e);
//       showToast("Failed to claim offer. Please try again.", "error");
//     }
//   };

//   const fetchHeroBanners = useCallback(async () => {
//     const { data, error } = await supabase
//       .from("hero_banners")
//       .select("image_path")
//       .eq("is_active", true)
//       .order("priority", { ascending: true });

//     const fallbackBanners: ImageSourcePropType[] = [
//       require("../../assets/images/1.png"),
//       require("../../assets/images/2.png"),
//       require("../../assets/images/3.png"),
//     ];

//     if (error) {
//       setHeroBanners(fallbackBanners);
//       return;
//     }

//     if (data && data.length > 0) {
//       const bannerUrls = data.map(
//         (banner) => ({ uri: `${SUPABASE_URL}/storage/v1/object/public/hero-images/${banner.image_path}` })
//       );
//       setHeroBanners(bannerUrls);
//       return;
//     }
//     setHeroBanners(fallbackBanners);
//   }, []);

//   // ✅ Fetch promotional banners with eligibility checks

// const fetchPromotionalBanners = useCallback(async () => {
//   const { data, error } = await supabase
//     .from("promotional_banners")
//     .select("*")
//     .eq("is_active", true)
//     .order("display_order", { ascending: true });

//   if (error) {
//     console.log("Promotional Banners error:", error);
//     return;
//   }

//   if (data) {
//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;

//             // ✅ Fetch banner IDs the user has already CONSUMED.
//       // A banner is consumed only when a booking that used it reaches COMPLETED.
//       const consumedBannerIds = new Set<string>();
//       if (userId) {
//         const { data: usedRows, error: usedError } = await supabase
//           .from("bookings")
//           .select("promotional_banner_id, work_status")
//           .eq("user_id", userId)
//           .not("promotional_banner_id", "is", null);

//         console.log("[Banner] raw used rows:", usedRows, "err:", usedError);

//         if (!usedError && usedRows) {
//           usedRows.forEach((row: any) => {
//             const ws = String(row.work_status || "").trim().toUpperCase();
//             if (ws === "COMPLETED" && row.promotional_banner_id) {
//               consumedBannerIds.add(row.promotional_banner_id);
//             }
//           });
//         }
//       }

//       console.log("[Banner] consumedBannerIds:", Array.from(consumedBannerIds));

//       let customerPincode: string | null = null;
//       let customerHubIds: string[] = [];

//       try {
//         const locResult = await LocationService.getSelectedLocation();
//         if (locResult && locResult.postalCode) {
//           customerPincode = locResult.postalCode;
//         }

//         if (customerPincode) {
//           const { data: hubData } = await supabase
//             .from("hub_locations")
//             .select("id")
//             .eq("pincode", customerPincode);

//           if (hubData) {
//             customerHubIds = hubData.map(h => h.id);
//           }
//         }
//       } catch (e) {
//         console.log("Error resolving customer location:", e);
//       }

//       const { data: bannerLocations } = await supabase
//         .from("promotional_banner_locations")
//         .select("banner_id, location_id");

//       const bannerLocMap: Record<string, string[]> = {};
//       if (bannerLocations) {
//         bannerLocations.forEach(bl => {
//           if (!bannerLocMap[bl.banner_id]) {
//             bannerLocMap[bl.banner_id] = [];
//           }
//           bannerLocMap[bl.banner_id].push(bl.location_id);
//         });
//       }

//       const { data: bannerServices } = await supabase
//         .from("promotional_banner_services")
//         .select("banner_id, service_id");

//       const bannerSvcMap: Record<string, string[]> = {};
//       if (bannerServices) {
//         bannerServices.forEach(bs => {
//           if (!bannerSvcMap[bs.banner_id]) {
//             bannerSvcMap[bs.banner_id] = [];
//           }
//           bannerSvcMap[bs.banner_id].push(bs.service_id);
//         });
//       }

//       const currentServiceId: string | null = null;

//       console.log("=== BANNER ELIGIBILITY CHECK ===");
//       console.log("User ID:", userId);
//       console.log("Consumed Banner IDs:", Array.from(consumedBannerIds));
//       console.log("Customer Pincode:", customerPincode);      console.log("Resolved Hub IDs:", customerHubIds);
//       console.log("Current Service ID:", currentServiceId);

//             const eligibleBanners = data.filter(banner => {
//         // 1. Hide if this user has already consumed THIS banner
//         if (consumedBannerIds.has(banner.id)) {
//           console.log(`Banner ${banner.id} hidden — already consumed by user.`);
//           return false;
//         }

//         // 2. Customer type — no longer tied to any global count.
//         // "new" and "everyone" always eligible until consumed.
//         // "existing" always eligible too (you can tighten this later).
//         let customerEligible = true;
//         if (banner.customer_type === "new") {
//           customerEligible = true;
//         } else if (banner.customer_type === "existing") {
//           customerEligible = true;
//         } else if (!banner.customer_type || banner.customer_type === "everyone") {
//           customerEligible = true;
//         }

//         // 3. Location check (unchanged)
//         let locationEligible = false;
//         if (!banner.pincode_scope || banner.pincode_scope === "all") {
//           locationEligible = true;
//         } else if (banner.pincode_scope === "selected") {
//           const allowedLocs = bannerLocMap[banner.id] || [];
//           locationEligible = customerHubIds.some(hubId => allowedLocs.includes(hubId));
//         }

//         const finalEligible = customerEligible && locationEligible;

//         console.log(
//           `Banner ${banner.id} | consumed:${consumedBannerIds.has(banner.id)} | CustType:${banner.customer_type}(${customerEligible}) | LocScope:${banner.pincode_scope}(${locationEligible}) | Final:${finalEligible}`
//         );
//         return finalEligible;
//       });
//       console.log("================================");
//       setPromotionalBanners(eligibleBanners);
//     } catch (err) {
//       console.error("Error evaluating banner eligibility:", err);
//       setPromotionalBanners(data);
//     }
//   }
// }, []);

//   const fetchPopups = useCallback(async () => {
//     if (hasShownPopupThisSession) return;

//     const { data: popupData } = await supabase
//       .from("app_popups")
//       .select("*")
//       .eq("is_active", true);

//     const { data: offersData } = await supabase
//       .from("offers")
//       .select("*")
//       .eq("is_offer_enabled", true);

//     if (popupData && popupData.length > 0) {
//       setAppPopups(popupData);
//     }

//     if (offersData && offersData.length > 0) {
//       setActiveOffers(offersData);
//     }

//     if (popupData && popupData.length > 0) {
//       setPopupType("APP_POPUP");
//       setShowPopup(true);
//       hasShownPopupThisSession = true;
//     } else if (offersData && offersData.length > 0) {
//       setPopupType("OFFERS");
//       setShowPopup(true);
//       hasShownPopupThisSession = true;
//     }
//   }, []);

//   useEffect(() => {
//     const loadAll = async () => {
//       try {
//         await Promise.all([fetchMainCategories(), fetchServices()]);
//         await Promise.all([fetchHeroBanners(), fetchPromotionalBanners(), fetchPopups()]);
//         await checkWelcomeReward();
//         await checkSignupOfferReward();
//       } catch (err) {
//         console.error("Home load error:", err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     // Wait for navigation transition to finish before fetching
//     const interactionPromise = InteractionManager.runAfterInteractions(() => {
//       loadAll();
//     });

//     return () => interactionPromise.cancel();
//   }, [fetchServices, fetchHeroBanners, fetchPromotionalBanners, fetchPopups, fetchMainCategories, checkWelcomeReward, checkSignupOfferReward]);

//   // 👇👇👇 ADD THE FOCUS BLOCK HERE 👇👇👇
//   useFocusEffect(
//     useCallback(() => {
//       console.log("[Banner Focus] Home focused → refreshing banners");
//       fetchPromotionalBanners();

//       const interval = setInterval(() => {
//         console.log("[Banner Poll] 30s polling refresh");
//         fetchPromotionalBanners();
//       }, 30_000);

//       return () => clearInterval(interval);
//     }, [fetchPromotionalBanners])
//   );

//   // ⬇️⬇️⬇️ ADD THE REALTIME USEEFFECT HERE ⬇️⬇️⬇️
//   useEffect(() => {
//     let subscription: any = null;
//     let isCancelled = false;

//     const setupRealtime = async () => {
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;

//       if (!userId || isCancelled) return;

//       console.log("[Banner Realtime] Subscribing for user:", userId);

//       subscription = supabase
//         .channel(`banner-bookings-${userId}`)
//         .on(
//           "postgres_changes",
//           {
//             event: "UPDATE",
//             schema: "public",
//             table: "bookings",
//             filter: `user_id=eq.${userId}`,
//           },
//           (payload: any) => {
//             const newStatus = String(payload.new?.work_status || "").toUpperCase();
//             const oldStatus = String(payload.old?.work_status || "").toUpperCase();
//             const bannerId = payload.new?.promotional_banner_id;

//             console.log(
//               "[Banner Realtime] Booking updated:",
//               payload.new?.id,
//               `${oldStatus} → ${newStatus}`,
//               "bannerId:",
//               bannerId
//             );

//             if (newStatus === "COMPLETED" && oldStatus !== "COMPLETED" && bannerId) {
//               console.log("[Banner Realtime] Banner booking completed → refreshing banners...");
//               fetchPromotionalBanners();
//             }
//           }        )
//         .subscribe((status) => {
//           console.log("[Banner Realtime] Subscription status:", status);
//         });
//     };

//     setupRealtime();

//     return () => {
//       isCancelled = true;
//       if (subscription) {
//         console.log("[Banner Realtime] Unsubscribing");
//         supabase.removeChannel(subscription);
//       }
//     };
//   }, [fetchPromotionalBanners]);
//   // ⬆️⬆️⬆️ END OF REALTIME USEEFFECT ⬆️⬆️⬆️
//   const onRefresh = async () => {
//     setRefreshing(true);
//     await Promise.all([fetchMainCategories(), fetchServices(), fetchHeroBanners(), fetchPromotionalBanners(), fetchPopups()]);
//     setRefreshing(false);
//   };

//   const tabs = useMemo(() => {
//     const categoryMap = new Map<string, number>();

//     // Filter services by active main category
//     const filteredServices = activeMainCategory
//       ? services.filter(s => s.main_category_id === activeMainCategory)
//       : services;

//     filteredServices.forEach((s) => {
//       if (s.service_type && !categoryMap.has(s.service_type)) {
//         categoryMap.set(s.service_type, s.category_order ?? 999);
//       }
//     });

//     const sorted = Array.from(categoryMap.entries()).sort((a, b) => a[1] - b[1]);

//     const result = sorted.map(([type]) => ({
//       label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//       value: type,
//     }));

//     if (result.length > 0) {
//       return [{ label: t("home.allServices"), value: "ALL" }, ...result];
//     }
//     return result;
//   }, [services, t, activeMainCategory]);

//   // Sync activeCategory when tabs change
//   useEffect(() => {
//     if (tabs.length > 0) {
//       const exists = tabs.find(t => t.value === activeCategory);
//       if (!exists) setActiveCategory(tabs[0].value);
//     }
//   }, [tabs, activeCategory]);

//   // ✅ Get unique sub-categories for the bottom sheet
//   const subCategories = useMemo(() => {
//     if (!selectedMainCategoryForSheet) return [];

//     // Use a map to track unique types AND their first found icon
//     const typeMap = new Map<string, { label: string, value: string, icon: string | null, order?: number }>();

//     services
//       .filter(s => s.main_category_id === selectedMainCategoryForSheet.id)
//       .forEach(s => {
//         if (s.service_type) {
//           const type = s.service_type;
//           const existing = typeMap.get(type);

//           // If we haven't found this type yet, OR if we found it but it didn't have an icon and this one does
//           if (!existing || (!existing.icon && s.category_icon_url)) {
//             typeMap.set(type, {
//               label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//               value: type,
//               icon: s.category_icon_url || existing?.icon || null,
//               order: s.category_order ?? existing?.order ?? 9999
//             });
//           }
//         }
//       });

//     const result = Array.from(typeMap.values());

//     // Add 4 specific containers for Insta Help if they don't exist
//     if (selectedMainCategoryForSheet.name === "Insta Help") {
//       const instaItems = [
//         "Kitchen Utensil Cleaning",
//         "Clothes Ironing",
//         "Clothes Folding",
//         "Floor Mopping"
//       ];

//       instaItems.forEach(label => {
//         if (!result.some(r => r.label === label)) {
//           result.push({
//             label,
//             value: label.toUpperCase().replace(/\s+/g, "_"),
//             icon: null,
//             order: 9999
//           });
//         }
//       });
//     }

//     result.sort((a, b) => {
//       const orderA = a.order ?? 9999;
//       const orderB = b.order ?? 9999;
//       if (orderA !== orderB) return orderA - orderB;
//       return a.label.localeCompare(b.label);
//     });

//     return result;
//   }, [services, selectedMainCategoryForSheet]);

//   // ✅ New hook to precalculate all subcategories for all main categories to render on HomeScreen
//   const allSubCategoriesByMainCategory = useMemo(() => {
//     const result = new Map<string, { label: string, value: string, icon: string | null, order?: number }[]>();

//     mainCategories.forEach(mainCat => {
//       const typeMap = new Map<string, { label: string, value: string, icon: string | null, order?: number }>();

//       services
//         .filter(s => s.main_category_id === mainCat.id)
//         .forEach(s => {
//           if (s.service_type) {
//             const type = s.service_type;
//             const existing = typeMap.get(type);

//             if (!existing || (!existing.icon && s.category_icon_url)) {
//               typeMap.set(type, {
//                 label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//                 value: type,
//                 icon: s.category_icon_url || existing?.icon || null,
//                 order: s.category_order ?? existing?.order ?? 9999
//               });
//             }
//           }
//         });

//       const catSubs = Array.from(typeMap.values());

//       if (mainCat.name === "Insta Help" || mainCat.name === "Express Home Cleaning") {
//         const instaItems = [
//           "Kitchen Utensil Cleaning",
//           "Clothes Ironing",
//           "Clothes Folding",
//           "Floor Mopping"
//         ];

//         instaItems.forEach(label => {
//           if (!catSubs.some(r => r.label === label)) {
//             catSubs.push({
//               label,
//               value: label.toUpperCase().replace(/\s+/g, "_"),
//               icon: null,
//               order: 9999
//             });
//           }
//         });
//       }

//       catSubs.sort((a, b) => {
//         const orderA = a.order ?? 9999;
//         const orderB = b.order ?? 9999;
//         if (orderA !== orderB) return orderA - orderB;
//         return a.label.localeCompare(b.label);
//       });

//       result.set(mainCat.id, catSubs);
//     });

//     return result;
//   }, [mainCategories, services]);

//   const getServicesForCategory = useCallback(
//     (categoryValue: string) => {
//       const search = (searchText ?? "").trim().toLowerCase();
//       return services.filter((service) => {
//         // Must match active Main Category if one is selected
//         if (activeMainCategory && service.main_category_id !== activeMainCategory) return false;

//         const matchesCategory = categoryValue === "ALL" || service.service_type === categoryValue;
//         if (!matchesCategory) return false;
//         if (search.length === 0) return true;

//         const title = (service.title ?? "").toLowerCase();
//         const type = (service.service_type ?? "").toLowerCase();

//         if (title.includes(search) || type.includes(search)) return true;
//         if (search.length > 3 && getLevenshteinDistance(search, type) <= 2) return true;
//         return false;
//       }).sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
//     },
//     [services, searchText, activeMainCategory]
//   );

//   const handleCategoryChange = useCallback(
//     (value: string) => {
//       setActiveCategory(value);
//       const idx = tabs.findIndex((t) => t.value === value);
//       if (idx >= 0 && pagerRef.current) {
//         isProgrammaticScroll.current = true;
//         pagerRef.current.scrollToIndex({ index: idx, animated: true });
//         setTimeout(() => { isProgrammaticScroll.current = false; }, 400);
//       }
//     },
//     [tabs]
//   );

//   const onPagerScrollEnd = useCallback(
//     (e: any) => {
//       if (isProgrammaticScroll.current) return;
//       const idx = Math.round(e.nativeEvent.contentOffset.x / width);
//       if (tabs[idx]) setActiveCategory(tabs[idx].value);
//     },
//     [tabs]
//   );

//   const renderCategoryPage = useCallback(
//     ({ item: tab }: { item: { label: string; value: string } }) => {
//       const pageServices = getServicesForCategory(tab.value);
//       return (
//         <View style={{ width }}>
//           {pageServices.length === 0 ? (
//             <View style={{ marginTop: 60, alignItems: "center" }}>
//               <Ionicons name="search-outline" size={40} color={theme.textMuted} />
//               <Text style={{ marginTop: 12, color: theme.textMuted, fontSize: 16 }}>{t("home.noResults")}</Text>
//             </View>
//           ) : (
//             <FlatList
//               data={pageServices}
//               keyExtractor={(s) => s.id}
//               scrollEnabled={false}
//               numColumns={2}
//               columnWrapperStyle={{ gap: 12, paddingHorizontal: 12 }}
//               renderItem={({ item }) => (
//                 <ServiceCard service={item} onPress={() => navigation.navigate("ServiceDetail", { service: item })} />
//               )}
//               contentContainerStyle={{ paddingBottom: 16 }}
//               onContentSizeChange={(_, h) => {
//                 if (measuredHeights[tab.value] !== h) {
//                   setMeasuredHeights((prev) => ({ ...prev, [tab.value]: h }));
//                 }
//               }}
//             />
//           )}
//         </View>
//       );
//     },
//     [getServicesForCategory, navigation, t, theme, measuredHeights]
//   );

//   const activeCategoryServices = getServicesForCategory(activeCategory);
//   const CARD_ROW_HEIGHT = 320; // Safe fallback height to prevent any layout cutoffs
//   const serviceRows = Math.max(1, Math.ceil(activeCategoryServices.length / 2));
//   const pagerHeight = activeCategoryServices.length === 0
//     ? 150
//     : (measuredHeights[activeCategory] || (serviceRows * CARD_ROW_HEIGHT));

//   // // Auto-slide effect
//   // useEffect(() => {
//   //   if (heroBanners.length <= 1) return;
//   //   const interval = setInterval(() => {
//   //     if (!isUserSwiping) {
//   //       setCurrentSlide((prev) => {
//   //         const next = (prev + 1) % heroBanners.length;
//   //         sliderRef.current?.scrollToIndex({ index: next, animated: true });
//   //         return next;
//   //       });
//   //     }
//   //   }, 4000);
//   //   return () => clearInterval(interval);
//   // }, [heroBanners.length, isUserSwiping]);

//     // ✅ Auto-advance the APP_POPUP carousel every 3 seconds
//   useEffect(() => {
//     if (!showPopup || popupType !== "APP_POPUP" || appPopups.length <= 1) return;

//     const interval = setInterval(() => {
//       setPopupIndex((prev) => {
//         const next = (prev + 1) % appPopups.length;
//         popupSliderRef.current?.scrollToIndex({ index: next, animated: true });
//         return next;
//       });
//     }, 1500); // 3 seconds per slide

//     return () => clearInterval(interval);
//   }, [showPopup, popupType, appPopups.length]);

//   const navigateToExpressCleaning = useCallback(() => {
//     // Check if it's a specific service
//     const expressService = services.find(s => s.title?.toLowerCase().includes("express"));
//     if (expressService) {
//       navigation.navigate("ServiceDetail", { service: expressService });
//       return;
//     }

//     // Check if it's a main category
//     const expressCategory = mainCategories.find(c => c.name.toLowerCase().includes("express"));
//     if (expressCategory) {
//       const subs = allSubCategoriesByMainCategory.get(expressCategory.id) || [];
//       navigation.navigate("CategoryServices", {
//         mainCategoryName: expressCategory.name,
//         mainCategoryId: expressCategory.id,
//         subCategories: subs
//       });
//       return;
//     }

//     // Fallback
//     scrollRef.current?.scrollTo({ y: servicesY || 0, animated: true });
//   }, [services, mainCategories, allSubCategoriesByMainCategory, navigation, servicesY]);

//   return (
//     <View style={{ flex: 1, backgroundColor: theme.background }}>
//       <SafeAreaView style={{ backgroundColor: "#FFC928", flex: 0 }} edges={["top"]} />
//       <StatusBar barStyle="dark-content" backgroundColor="#FFC928" />

//         <ScrollView
//           ref={scrollRef}
//           onScroll={(e) => setShowGoUp(e.nativeEvent.contentOffset.y > 200)}
//           scrollEventThrottle={16}

//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={onRefresh}
//               tintColor={theme.primary}
//               colors={[theme.primary]}
//               progressBackgroundColor={theme.background}
//             />
//           }
//           contentContainerStyle={[{ backgroundColor: theme.background }, bottomNavPadding]}
//         >
//           {/* 1. Header (Logo + Search) */}
//           <Header />

//           {/* 2. Hero Slider */}
//           <HomeHero onBookNow={navigateToExpressCleaning} />

//           {/* New User Promo Banner (Matching Website Image 1) */}
//           <PromotionalBannerSlider banners={promotionalBanners} theme={theme} onBannerPress={handleBannerPress} />

//           {/* 3. Main Category Grid (Explore all services) */}
//           {mainCategories.length > 0 && (
//             <View style={styles.gridContainer} onLayout={(e) => setServicesY(e.nativeEvent.layout.y)}>
//               <View style={styles.grid}>
//                 {mainCategories.map((mainCat) => (
//                   <Pressable
//                     key={mainCat.id}
//                     style={styles.gridItem}
//                     onPress={() => {
//                       const subs = allSubCategoriesByMainCategory.get(mainCat.id) || [];
//                       navigation.navigate("CategoryServices", {
//                         mainCategoryName: mainCat.name,
//                         mainCategoryId: mainCat.id,
//                         subCategories: subs
//                       });
//                     }}
//                   >
//                     {({ pressed }) => (
//                       <>
//                         <View style={[styles.gridIconContainer, pressed && styles.gridItemActive]}>
//                           {mainCat.icon_url ? (
//                             <Image source={{ uri: mainCat.icon_url }} style={styles.gridIcon} contentFit="contain" />
//                           ) : (
//                             <Ionicons name="apps-outline" size={32} color={theme.primary} />
//                           )}
//                         </View>
//                         <Text style={[styles.gridLabel, { color: theme.text }]} numberOfLines={2}>
//                           {mainCat.name}
//                         </Text>
//                       </>
//                     )}
//                   </Pressable>
//                 ))}
//               </View>
//             </View>
//           )}

//           {/* 6. Why Choose Us Section */}
//           <WhyChooseUs onBookNow={navigateToExpressCleaning} />
//         </ScrollView>

//       {/* Popups (Festive & Offers) */}
//       <Modal visible={showPopup && !!popupType} transparent animationType="fade" onRequestClose={() => setShowPopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => {
//           if (popupType === "APP_POPUP" && activeOffers.length > 0) {
//             setPopupType("OFFERS");
//           } else {
//             setShowPopup(false);
//           }
//         }}>
//           <AnimatedGradientBorder borderRadius={20} borderWidth={2} animationSpeed={3} style={{ width: popupType === "APP_POPUP" ? POPUP_WIDTH : "90%" }}>
//             <Pressable onPress={(e) => e.stopPropagation()} style={[popupStyles.container, { backgroundColor: theme.background }]}>
//               <Pressable style={popupStyles.closeBtn} onPress={() => {
//                 if (popupType === "APP_POPUP" && activeOffers.length > 0) {
//                   setPopupType("OFFERS");
//                 } else {
//                   setShowPopup(false);
//                 }
//               }}>
//                 <Ionicons name="close" size={22} color="#fff" />
//               </Pressable>

//               {popupType === "APP_POPUP" ? (
//                 <View>
//                   <FlatList
//                     ref={popupSliderRef}
//                     data={appPopups}
//                     horizontal
//                     pagingEnabled
//                     showsHorizontalScrollIndicator={false}
//                     onMomentumScrollEnd={(e) => setPopupIndex(Math.round(e.nativeEvent.contentOffset.x / POPUP_WIDTH))}
//                     renderItem={({ item }) => (
//                       <View style={{ width: POPUP_WIDTH }}>
//                         {item.image_url ? <Image source={{ uri: item.image_url }} style={popupStyles.appImage} /> : <View style={[popupStyles.appImage, { backgroundColor: theme.surfaceVariant }]} />}
//                         <View style={popupStyles.appContent}>
//                           <Text style={[popupStyles.appTitle, { color: theme.text }]}>{item.title}</Text>
//                           {item.description && <Text style={[popupStyles.appDesc, { color: theme.textLight }]}>{item.description}</Text>}
//                         </View>
//                       </View>
//                     )}
//                   />
//                   {appPopups.length > 1 && (
//                     <View style={popupStyles.dotsRow}>
//                       {appPopups.map((_, i) => <View key={i} style={[popupStyles.pDot, i === popupIndex && { backgroundColor: theme.primary, width: 18 }]} />)}
//                     </View>
//                   )}
//                 </View>
//               ) : (
//                 <View style={popupStyles.offersView}>
//                   <View style={[popupStyles.offHeader, { backgroundColor: theme.primary }]}>
//                     <Text style={popupStyles.offHeaderText}>🎉 Special Offers</Text>
//                   </View>
//                   {activeOffers.map((off, i) => (
//                     <Pressable
//                       key={i}
//                       style={[popupStyles.offItem, { borderBottomColor: theme.border }]}
//                       onPress={async () => {
//                         setShowPopup(false);
//                         const matchingSvc = services.find((s) => s.title === off.title);
//                         if (matchingSvc) {
//                           await setClaimedOffer({
//                             type: "GENERIC_OFFER",
//                             serviceId: matchingSvc.id,
//                             serviceTitle: matchingSvc.title,
//                             offerPercentage: off.offer_percentage || 40,
//                             offerPrice: (off as any).offer_price || (off as any).fixed_price,
//                             claimedAt: new Date().toISOString(),
//                           });
//                           navigation.navigate("ServiceDetail", { service: matchingSvc });
//                         }
//                       }}
//                     >
//                       <View style={{ flex: 1 }}>
//                         <Text style={popupStyles.offType}>{off.service_type}</Text>
//                         <Text style={[popupStyles.offTitle, { color: theme.text }]}>{off.title}</Text>
//                       </View>
//                       <View style={[popupStyles.offBadge, { backgroundColor: theme.primary + "20", borderColor: theme.primary }]}>
//                         <Text style={{ color: theme.primary, fontWeight: '800' }}>{off.offer_percentage}% OFF</Text>
//                       </View>
//                     </Pressable>
//                   ))}
//                   <Pressable style={[popupStyles.footerBtn, { backgroundColor: theme.primary }]} onPress={() => setShowPopup(false)}><Text style={{ fontWeight: '700' }}>Browse Services</Text></Pressable>
//                 </View>
//               )}
//             </Pressable>
//           </AnimatedGradientBorder>
//         </Pressable>
//       </Modal>

//       {/* Welcome Reward Popup */}
//       <Modal visible={showWelcomePopup} transparent animationType="slide" onRequestClose={() => setShowWelcomePopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowWelcomePopup(false)}>
//           <View style={[popupStyles.welcomeCard, { backgroundColor: theme.background }]}>
//             <View style={popupStyles.rewardIconContainer}>
//               <Ionicons name="gift" size={50} color={COLORS.saffron} />
//             </View>
//             <Text style={[popupStyles.welcomeTitle, { color: theme.text }]}>Welcome Reward! 🎉</Text>
//             <Text style={[popupStyles.welcomeDesc, { color: theme.textLight }]}>
//               Thanks for joining us! Here is your ₹50 reward for using a referral code.
//             </Text>
//             <View style={[popupStyles.couponBox, { backgroundColor: theme.surfaceVariant }]}>
//               <Text style={[popupStyles.couponCodeText, { color: theme.text }]}>{welcomeCoupon}</Text>
//               <TouchableOpacity onPress={() => {
//                 Clipboard.setString(welcomeCoupon);
//                 showToast("Code copied!", "success");
//               }}>
//                 <Ionicons name="copy-outline" size={24} color={theme.primary} />
//               </TouchableOpacity>
//             </View>
//             <TouchableOpacity
//               style={[popupStyles.footerBtn, { backgroundColor: theme.primary, width: '100%', margin: 0, marginTop: 24 }]}
//               onPress={() => setShowWelcomePopup(false)}
//             >
//               <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Great, Thanks!</Text>
//             </TouchableOpacity>
//           </View>
//         </Pressable>
//       </Modal>

//       {/* 40% OFF Post-Signup Service Claim Popup */}
//       <Modal visible={showSignupOfferPopup} transparent animationType="slide" onRequestClose={() => setShowSignupOfferPopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowSignupOfferPopup(false)}>
//           <Pressable onPress={(e) => e.stopPropagation()} style={[popupStyles.signupCard, { backgroundColor: theme.background }]}>

//             {/* Header Row */}
//             <View style={popupStyles.signupHeaderRow}>
//               <View style={[popupStyles.offerBadgeTag, { backgroundColor: COLORS.saffron + "20", borderColor: COLORS.saffron }]}>
//                 <Ionicons name="sparkles" size={16} color={COLORS.saffron} />
//                 <Text style={[popupStyles.offerBadgeText, { color: COLORS.saffron }]}>40% OFF UNLOCKED</Text>
//               </View>
//               <Pressable onPress={() => setShowSignupOfferPopup(false)} style={[popupStyles.iconCloseBtn, { backgroundColor: theme.surfaceVariant || "#F0F0F0" }]}>
//                 <Ionicons name="close" size={20} color={theme.text} />
//               </Pressable>
//             </View>

//             {/* Icon Banner */}
//             <View style={popupStyles.giftIconContainer}>
//               <Ionicons name="sparkles-sharp" size={42} color={COLORS.saffron} />
//             </View>

//             {/* Title */}
//             <Text style={[popupStyles.signupModalTitle, { color: theme.text }]}>
//               Claim Your 40% OFF! 🎉
//             </Text>

//             {/* Selected Service Highlight Box */}
//             <View style={[popupStyles.serviceHighlightCard, { backgroundColor: theme.surfaceVariant || "#F8FAFC", borderColor: theme.primary + "40" }]}>
//               <Text style={[popupStyles.serviceHighlightLabel, { color: theme.textLight }]}>
//                 Selected Service Discount:
//               </Text>
//               <Text style={[popupStyles.serviceHighlightTitle, { color: theme.primary }]}>
//                 {signupOfferInfo?.title || "Selected Service"}
//               </Text>
//               <View style={[popupStyles.discountPill, { backgroundColor: theme.primary }]}>
//                 <Text style={popupStyles.discountPillText}>40% OFF Discount Active</Text>
//               </View>
//             </View>

//             {/* Action Buttons */}
//             <TouchableOpacity
//               style={[popupStyles.signupPrimaryBtn, { backgroundColor: theme.primary, marginTop: 10 }]}
//               onPress={handleGoToSignupService}
//               activeOpacity={0.85}
//             >
//               <Text style={popupStyles.signupPrimaryBtnText}>
//                 Claim Offer
//               </Text>
//               <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
//             </TouchableOpacity>

//             <TouchableOpacity
//               style={[popupStyles.signupSecondaryBtn, { borderColor: theme.border || "#E2E8F0" }]}
//               onPress={() => setShowSignupOfferPopup(false)}
//               activeOpacity={0.7}
//             >
//               <Text style={[popupStyles.signupSecondaryBtnText, { color: theme.textLight }]}>
//                 Browse Services
//               </Text>
//             </TouchableOpacity>
//           </Pressable>
//         </Pressable>
//       </Modal>

//       {/* Promotional Banner Selected Service Modal */}
//       <Modal visible={showServiceSelectModal} transparent animationType="slide" onRequestClose={() => setShowServiceSelectModal(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowServiceSelectModal(false)}>
//           <Pressable onPress={(e) => e.stopPropagation()} style={[sheetStyles.sheetContainer, { backgroundColor: theme.background, position: 'absolute', bottom: 0, width: '100%', padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24 }]}>
//             <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
//               <Text style={{ fontSize: 20, fontWeight: '800', color: theme.text }}>Special Offer</Text>
//               <Pressable onPress={() => setShowServiceSelectModal(false)} style={[popupStyles.iconCloseBtn, { backgroundColor: theme.surfaceVariant || "#F0F0F0" }]}>
//                 <Ionicons name="close" size={20} color={theme.text} />
//               </Pressable>
//             </View>

//             <Text style={{ fontSize: 14, color: theme.textLight, marginBottom: 20 }}>Select a service to use this offer. Only ONE service can be selected.</Text>

//             {loadingPromoServices ? (
//               <View style={{ paddingVertical: 40, alignItems: 'center' }}>
//                 <ActivityIndicator size="large" color={theme.primary} />
//                 <Text style={{ marginTop: 12, color: theme.textLight }}>Loading services...</Text>
//               </View>
//             ) : promoBannerServices.length === 0 ? (
//               <View style={{ paddingVertical: 40, alignItems: 'center' }}>
//                 <Text style={{ color: theme.textLight }}>No services available for this offer.</Text>
//               </View>
//             ) : (
//               <ScrollView style={{ maxHeight: height * 0.4, marginBottom: 20 }}>
//                 {promoBannerServices.map((svc) => {
//                   const isSelected = selectedPromoServiceId === svc.id;
//                   return (
//                     <TouchableOpacity
//                       key={svc.id}
//                       style={{
//                         flexDirection: 'row',
//                         alignItems: 'center',
//                         paddingVertical: 14,
//                         paddingHorizontal: 16,
//                         borderWidth: 1,
//                         borderColor: isSelected ? theme.primary : (theme.border || "#E2E8F0"),
//                         borderRadius: 12,
//                         marginBottom: 10,
//                         backgroundColor: isSelected ? theme.primary + "10" : "transparent"
//                       }}
//                       onPress={() => setSelectedPromoServiceId(svc.id)}
//                       activeOpacity={0.7}
//                     >
//                       <View style={{
//                         width: 20,
//                         height: 20,
//                         borderRadius: 10,
//                         borderWidth: 2,
//                         borderColor: isSelected ? theme.primary : "#CBD5E1",
//                         marginRight: 12,
//                         justifyContent: 'center',
//                         alignItems: 'center'
//                       }}>
//                         {isSelected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary }} />}
//                       </View>
//                       <Text style={{ fontSize: 15, fontWeight: isSelected ? '700' : '500', color: theme.text }}>{svc.title}</Text>
//                     </TouchableOpacity>
//                   );
//                 })}
//               </ScrollView>
//             )}

//             <View style={{ flexDirection: 'row', gap: 12, marginTop: 'auto' }}>
//               <TouchableOpacity
//                 style={{ flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: theme.border || "#E2E8F0", alignItems: 'center', justifyContent: 'center' }}
//                 onPress={() => setShowServiceSelectModal(false)}
//               >
//                 <Text style={{ fontSize: 15, fontWeight: '600', color: theme.textLight }}>Cancel</Text>
//               </TouchableOpacity>
//               <TouchableOpacity
//                 style={{
//                   flex: 1,
//                   paddingVertical: 14,
//                   borderRadius: 14,
//                   backgroundColor: selectedPromoServiceId ? theme.primary : "#E2E8F0",
//                   alignItems: 'center',
//                   justifyContent: 'center'
//                 }}
//                 onPress={handleSelectedServiceClaim}
//                 disabled={!selectedPromoServiceId || loadingPromoServices}
//               >
//                 <Text style={{ fontSize: 15, fontWeight: '700', color: selectedPromoServiceId ? "#FFFFFF" : "#94A3B8" }}>Claim Offer</Text>
//               </TouchableOpacity>
//             </View>
//           </Pressable>
//         </Pressable>
//       </Modal>

//       {/* Floating Go Up Button */}

//       {showGoUp && (
//         <TouchableOpacity
//           style={[goUpStyles.goUpBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
//           onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
//           activeOpacity={0.85}
//         >
//           <Ionicons name="arrow-up" size={24} color={COLORS.saffron} />
//         </TouchableOpacity>
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   center: { flex: 1, justifyContent: "center", alignItems: "center" },
//   homeSearchContainer: {
//     marginHorizontal: 16,
//     marginTop: 16,
//     marginBottom: 8,
//     borderWidth: 1,
//     borderColor: "#E2E8F0",
//     borderRadius: 24,
//     paddingHorizontal: 16,
//     height: 52,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 10,
//     backgroundColor: "#FFFFFF",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.05,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   homeSearchInput: {
//     flex: 1,
//     fontSize: 14,
//     fontWeight: "500",
//   },
//   dots: { position: "absolute", bottom: 12, alignSelf: "center", flexDirection: "row", gap: 6 },
//   dot: { height: 8, borderRadius: 4 },
//   titleRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
//   titleBar: { width: 4, height: 22, backgroundColor: COLORS.saffron, borderRadius: 2 },
//   titleText: { fontSize: 20, fontWeight: "800" },
//   sectionTitle: { fontSize: 18, fontWeight: "700", marginLeft: 16, marginTop: 24, marginBottom: 16 },
//   gridContainer: { paddingHorizontal: 12 },
//   grid: { flexDirection: "row", flexWrap: "wrap" },
//   gridItem: { width: "33.33%", alignItems: "center", marginBottom: 20, paddingHorizontal: 4 },
//   gridItemActive: { opacity: 0.7 },
//   gridIconContainer: {
//     width: "100%",
//     aspectRatio: 1,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 10,
//     backgroundColor: "#F5F7FA",
//     overflow: "hidden", // Ensures image stays within rounded corners
//   },
//   gridIcon: { width: "85%", height: "85%" },
//   gridLabel: { fontSize: 13, fontWeight: "600", textAlign: "center", lineHeight: 18 },
// });

// const popupStyles = StyleSheet.create({
//   overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
//   container: { borderRadius: 20, overflow: "hidden" },
//   closeBtn: { position: "absolute", top: 12, right: 12, zIndex: 20, backgroundColor: "rgba(0,0,0,0.4)", borderRadius: 20, padding: 4 },
//   appImage: { width: "100%", height: 200 },
//   appContent: { padding: 20, alignItems: "center" },
//   appTitle: { fontSize: 18, fontWeight: "800", textAlign: "center" },
//   appDesc: { fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 18 },
//   dotsRow: { flexDirection: "row", justifyContent: "center", paddingBottom: 16, gap: 6 },
//   pDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#ccc" },
//   offersView: { width: "100%" },
//   offHeader: { padding: 16, alignItems: "center" },
//   offHeaderText: { fontSize: 18, fontWeight: "800", color: "#000" },
//   offItem: { flexDirection: "row", padding: 16, borderBottomWidth: 1, alignItems: "center" },
//   offType: { fontSize: 10, color: "#999", fontWeight: "700" },
//   offTitle: { fontSize: 14, fontWeight: "700", marginTop: 2 },
//   offBadge: { padding: 6, borderRadius: 8, borderWidth: 1 },
//   footerBtn: { margin: 16, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
//   welcomeCard: {
//     width: "85%",
//     padding: 24,
//     borderRadius: 24,
//     alignItems: "center",
//     elevation: 5,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.2,
//     shadowRadius: 10,
//   },
//   rewardIconContainer: {
//     width: 80,
//     height: 80,
//     borderRadius: 40,
//     backgroundColor: "rgba(244, 196, 48, 0.15)",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 20,
//   },
//   welcomeTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 10,
//   },
//   welcomeDesc: {
//     fontSize: 14,
//     textAlign: "center",
//     marginBottom: 24,
//     lineHeight: 20,
//   },
//   couponBox: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     width: "100%",
//     padding: 16,
//     borderRadius: 16,
//     borderStyle: "dashed",
//     borderWidth: 2,
//     borderColor: COLORS.saffron,
//   },
//   couponCodeText: {
//     fontSize: 20,
//     fontWeight: "800",
//     letterSpacing: 1,
//   },
//   signupCard: {
//     width: "88%",
//     padding: 22,
//     borderRadius: 24,
//     alignItems: "center",
//     elevation: 8,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.25,
//     shadowRadius: 12,
//   },
//   signupHeaderRow: {
//     width: "100%",
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   offerBadgeTag: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     borderWidth: 1,
//     gap: 6,
//   },
//   offerBadgeText: {
//     fontSize: 12,
//     fontWeight: "800",
//     letterSpacing: 0.5,
//   },
//   iconCloseBtn: {
//     width: 32,
//     height: 32,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   giftIconContainer: {
//     width: 72,
//     height: 72,
//     borderRadius: 36,
//     backgroundColor: "rgba(244, 196, 48, 0.18)",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   signupModalTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 14,
//   },
//   serviceHighlightCard: {
//     width: "100%",
//     padding: 16,
//     borderRadius: 16,
//     borderWidth: 1,
//     alignItems: "center",
//     marginBottom: 14,
//   },
//   serviceHighlightLabel: {
//     fontSize: 12,
//     fontWeight: "600",
//     marginBottom: 4,
//   },
//   serviceHighlightTitle: {
//     fontSize: 18,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 8,
//   },
//   discountPill: {
//     paddingHorizontal: 12,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   discountPillText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "800",
//   },
//   signupModalDesc: {
//     fontSize: 13,
//     textAlign: "center",
//     lineHeight: 19,
//     marginBottom: 20,
//   },
//   signupPrimaryBtn: {
//     flexDirection: "row",
//     width: "100%",
//     paddingVertical: 14,
//     borderRadius: 14,
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: 10,
//     elevation: 2,
//   },
//   signupPrimaryBtnText: {
//     color: "#FFFFFF",
//     fontSize: 15,
//     fontWeight: "700",
//   },
//   signupSecondaryBtn: {
//     width: "100%",
//     paddingVertical: 12,
//     borderRadius: 14,
//     borderWidth: 1,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   signupSecondaryBtnText: {
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });

// const sheetStyles = StyleSheet.create({
//   overlay: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.5)",
//     justifyContent: "flex-end",
//   },
//   sheetContainer: {
//     width: "100%",
//     maxHeight: height * 0.85,
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     paddingTop: 24,
//     paddingBottom: 40,
//   },
//   header: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     paddingHorizontal: 24,
//     marginBottom: 20,
//   },
//   title: {
//     fontSize: 22,
//     fontWeight: "800",
//   },
//   closeButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   content: {
//     paddingHorizontal: 20,
//   },
//   categoryGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     paddingTop: 10,
//   },
//   categoryItem: {
//     width: "25%",
//     alignItems: "center",
//     marginBottom: 24,
//     paddingHorizontal: 4,
//   },
//   categoryIconContainer: {
//     width: "100%",
//     aspectRatio: 1,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 8,
//   },
//   categoryLabel: {
//     fontSize: 12,
//     fontWeight: "600",
//     textAlign: "center",
//     lineHeight: 16,
//   },
//   categoryImage: {
//     width: "70%",
//     height: "70%",
//   },
// });

// const goUpStyles = StyleSheet.create({
//   goUpBtn: {
//     position: "absolute",
//     bottom: 30,
//     alignSelf: "center",
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     justifyContent: "center",
//     alignItems: "center",
//     borderWidth: 1,
//     elevation: 6,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.25,
//     shadowRadius: 6,
//   },
// });

// const promoBannerStyles = StyleSheet.create({
//   container: {
//     marginHorizontal: 16,
//     marginTop: 10,
//     marginBottom: 10,
//     backgroundColor: "#0F172A",
//     borderRadius: 12,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     flexDirection: "row",
//     overflow: "hidden",
//     alignItems: "center",
//   },
//   leftContent: {
//     flex: 0.65,
//     justifyContent: "center",
//   },
//   discountText: {
//     color: "#FFC928",
//     fontSize: 22,
//     fontWeight: "900",
//     marginBottom: 0,
//     letterSpacing: -0.5,
//   },
//   subTitleText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "700",
//     marginBottom: 2,
//   },
//   descriptionText: {
//     color: "#94A3B8",
//     fontSize: 10,
//     fontWeight: "500",
//     lineHeight: 14,
//     marginBottom: 6,
//   },
//   claimBtn: {
//     backgroundColor: "#FFC928",
//     paddingVertical: 5,
//     paddingHorizontal: 12,
//     borderRadius: 16,
//     alignSelf: "flex-start",
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   claimBtnText: {
//     color: "#0F172A",
//     fontWeight: "700",
//     fontSize: 10,
//   },
//   bannerImage: {
//     width: "40%",
//     height: "120%",
//     position: "absolute",
//     right: -10,
//     bottom: -10,
//   },
//   tagContainer: {
//     position: "absolute",
//     top: 0,
//     right: 12,
//     backgroundColor: "#FFC928",
//     paddingVertical: 4,
//     paddingHorizontal: 6,
//     borderBottomLeftRadius: 4,
//     borderBottomRightRadius: 4,
//     alignItems: "center",
//     zIndex: 10,
//   },
//   tagText: {
//     color: "#0F172A",
//     fontSize: 7,
//     fontWeight: "800",
//     textAlign: "center",
//     lineHeight: 9,
//   }
// });

// import { Ionicons } from "@expo/vector-icons";
// import { useFocusEffect, useIsFocused } from "@react-navigation/native";
// import { Image } from "expo-image";
// import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import {
//   ActivityIndicator,
//   Clipboard,
//   Dimensions,
//   FlatList,
//   ImageSourcePropType,
//   InteractionManager,
//   Modal,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View
// } from "react-native";
// import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

// import AnimatedGradientBorder from "../components/AnimatedGradientBorder";

// import Header from "../components/Header";
// import HomeHero from "../components/HomeHero";
// import PromotionalBannerSlider, { PromotionalBanner } from "../components/PromotionalBannerSlider";
// import ServiceCard from "../components/ServiceCard";
// import WhyChooseUs from "../components/WhyChooseUs";
// import { useLanguage } from "../context/LanguageContext";
// import { useTheme } from "../context/ThemeContext"; // @ts-ignore
// import { useBottomNavPadding } from "../hooks/useBottomNavPadding";
// import { useNotification } from "../hooks/useNotification";
// import { supabase, SUPABASE_URL } from "../lib/supabase";
// import LocationService from '../services/LocationService';
// import { COLORS } from "../theme/colors";
// import { MainCategory, Service } from "../types/service";
// import { clearClaimedOffer, getClaimedOffer, setClaimedOffer } from "../utils/priceUtils";

// const { width, height } = Dimensions.get("window");
// const SLIDER_HEIGHT = height * 0.25; // Increased height to reduce empty space

// // ✅ Fuzzy Search Helper (Levenshtein Distance)
// const getLevenshteinDistance = (a: string, b: string) => {
//   const matrix: number[][] = [];

//   for (let i = 0; i <= b.length; i++) {
//     matrix[i] = [i];
//   }
//   for (let j = 0; j <= a.length; j++) {
//     matrix[0][j] = j;
//   }

//   for (let i = 1; i <= b.length; i++) {
//     for (let j = 1; j <= a.length; j++) {
//       if (b.charAt(i - 1) === a.charAt(j - 1)) {
//         matrix[i][j] = matrix[i - 1][j - 1];
//       } else {
//         matrix[i][j] = Math.min(
//           matrix[i - 1][j - 1] + 1,
//           matrix[i][j - 1] + 1,
//           matrix[i - 1][j] + 1
//         );
//       }
//     }
//   }

//   return matrix[b.length][a.length];
// };

// // ✅ Module-level flag: only show popup once per app session
// let hasShownPopupThisSession = false;

// export default function HomeScreen({ navigation }: any) {
//   const { t } = useLanguage();
//   const { theme } = useTheme();
//   const [services, setServices] = useState<Service[]>([]);
//   const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
//   const [activeMainCategory, setActiveMainCategory] = useState<string | null>(null);
//   const [activeCategory, setActiveCategory] = useState("ALL");
//   const [measuredHeights, setMeasuredHeights] = useState<{ [key: string]: number }>({});
//   const [searchText, setSearchText] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const insets = useSafeAreaInsets();
//   const bottomNavPadding = useBottomNavPadding();

//   // ✅ Hero banners state
//   const [heroBanners, setHeroBanners] = useState<ImageSourcePropType[]>([]);
//   const [promotionalBanners, setPromotionalBanners] = useState<PromotionalBanner[]>([]);

//   // ✅ Refs
//   const sliderRef = useRef<FlatList>(null);
//   const pagerRef = useRef<FlatList>(null);
//   const scrollRef = useRef<ScrollView>(null); // Main ScrollView ref
//   const isProgrammaticScroll = useRef(false);
//   const [showGoUp, setShowGoUp] = useState(false);
//   const popupSliderRef = useRef<FlatList>(null);

//   const [currentSlide, setCurrentSlide] = useState(0);
//   const [isUserSwiping, setIsUserSwiping] = useState(false);
//   const [servicesY, setServicesY] = useState(0); // Store Y position of services section

//   // ✅ Popup state
//   const POPUP_WIDTH = Math.min(width - 48, 360);
//   const [popupType, setPopupType] = useState<"APP_POPUP" | "OFFERS" | null>(null);
//   const [appPopups, setAppPopups] = useState<{ title: string; description: string | null; image_url: string | null }[]>([]);
//   const [popupIndex, setPopupIndex] = useState(0);
//   const [activeOffers, setActiveOffers] = useState<{ service_type: string; title: string; offer_percentage: number; description: string | null }[]>([]);
//   const [showPopup, setShowPopup] = useState(false);
//   const { showToast } = useNotification();

//   // ✅ Welcome Reward Popup state
//   const [showWelcomePopup, setShowWelcomePopup] = useState(false);
//   const [welcomeCoupon, setWelcomeCoupon] = useState("");

//   // ✅ Signup 40% OFF Offer Popup state
//   const [showSignupOfferPopup, setShowSignupOfferPopup] = useState(false);
//   const [signupOfferInfo, setSignupOfferInfo] = useState<{ title: string; id?: string } | null>(null);

//   // ✅ Promo Banner state
//   const [activePromoBanner, setActivePromoBanner] = useState<PromotionalBanner | null>(null);
//   const [loadingPromoServices, setLoadingPromoServices] = useState(false);
//   const [showServiceSelectModal, setShowServiceSelectModal] = useState(false);
//   const [selectedPromoServiceId, setSelectedPromoServiceId] = useState<string | null>(null);
//   const [promoBannerServices, setPromoBannerServices] = useState<any[]>([]);

//   const checkWelcomeReward = useCallback(async () => {
//     try {
//       // Safely get the session without forcing a stressful backend refresh
//       const { data: { session }, error: refreshError } = await supabase.auth.getSession();
//       if (refreshError) throw refreshError;

//       const user = session?.user;
//       console.log("🔍 Checking Welcome Reward metadata...");

//       if (user?.user_metadata?.show_welcome_reward && user?.user_metadata?.welcome_coupon_code) {
//         console.log("🎁 Welcome Reward detected!", user.user_metadata.welcome_coupon_code);
//         setWelcomeCoupon(user.user_metadata.welcome_coupon_code);

//         // Short delay to ensure other UI is ready
//         setTimeout(() => {
//           setShowWelcomePopup(true);
//         }, 1000);

//         // Update metadata to NOT show it again
//         await supabase.auth.updateUser({
//           data: { show_welcome_reward: false }
//         });
//       }
//     } catch (err) {
//       console.error("Error checking welcome reward:", err);
//     }
//   }, []);

//   const checkSignupOfferReward = useCallback(async () => {
//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       const user = session?.user;

//       const serviceTitle = user?.user_metadata?.signup_service_title;
//       const serviceId = user?.user_metadata?.signup_service_id;
//       const shouldShow = user?.user_metadata?.show_signup_offer_popup;

//       if (shouldShow && serviceTitle) {
//         setSignupOfferInfo({ title: serviceTitle, id: serviceId });

//         setTimeout(() => {
//           setShowSignupOfferPopup(true);
//         }, 800);

//         // Update metadata to NOT show it again on future visits
//         await supabase.auth.updateUser({
//           data: { show_signup_offer_popup: false }
//         });
//       }
//     } catch (err) {
//       console.error("Error checking signup offer reward:", err);
//     }
//   }, []);

//   const handleGoToSignupService = useCallback(async () => {
//     setShowSignupOfferPopup(false);
//     if (!signupOfferInfo) return;

//     // Search in loaded services list
//     let matchingSvc = services.find(
//       (s) =>
//         (signupOfferInfo.id && s.id === signupOfferInfo.id) ||
//         (signupOfferInfo.title && s.title?.toLowerCase().trim() === signupOfferInfo.title?.toLowerCase().trim())
//     );

//     // If not found in memory, query database directly
//     if (!matchingSvc) {
//       try {
//         let query = supabase.from("services").select("*");
//         if (signupOfferInfo.id) {
//           query = query.eq("id", signupOfferInfo.id);
//         } else if (signupOfferInfo.title) {
//           query = query.eq("title", signupOfferInfo.title);
//         }
//         const { data } = await query.maybeSingle();
//         if (data) matchingSvc = data;
//       } catch (e) {
//         console.log("Error querying service for signup offer:", e);
//       }
//     }

//     if (matchingSvc) {
//       navigation.navigate("ServiceDetail", { service: matchingSvc });
//     } else {
//       showToast("40% OFF discount saved! Browse services to select your booking.", "info");
//     }
//   }, [signupOfferInfo, services, navigation, showToast]);

//   // ✅ Category Sheet state
//   const [categorySheetVisible, setCategorySheetVisible] = useState(false);
//   const [selectedMainCategoryForSheet, setSelectedMainCategoryForSheet] = useState<MainCategory | null>(null);
//   const isFocused = useIsFocused();

//   const fetchServices = useCallback(async () => {
//     const { data, error } = await supabase.from("services").select("*");

//     if (error) {
//       console.log("Supabase error:", error);
//       return;
//     }

//     let serviceList = data || [];

//     // ✅ Fetch active offers
//     const { data: offersData } = await supabase
//       .from("offers")
//       .select("title, offer_percentage")
//       .eq("is_offer_enabled", true);

//     if (offersData && offersData.length > 0) {
//       serviceList = serviceList.map((svc: any) => {
//         const matchingOffer = offersData.find(
//           (o) => o.title.toLowerCase() === svc.title.toLowerCase()
//         );
//         if (matchingOffer && matchingOffer.offer_percentage > 0) {
//           return {
//             ...svc,
//             discount_label: `${matchingOffer.offer_percentage}% OFF`,
//             discount_percent: matchingOffer.offer_percentage,
//           };
//         }
//         return svc;
//       });
//     }

//     setServices(serviceList);
//   }, []);

//   const fetchMainCategories = useCallback(async () => {
//     const { data, error } = await supabase
//       .from("main_categories")
//       .select("*")
//       .order("sort_order", { ascending: true });

//     if (error) {
//       console.log("Main Categories error:", error);
//       return;
//     }
//     setMainCategories(data || []);
//     // Optional: Set the first one as active by default if you want
//     // if (data && data.length > 0) setActiveMainCategory(data[0].id);
//   }, []);

//   const handleBannerPress = useCallback(async (banner: PromotionalBanner) => {
//     console.log("[PROMO] Banner tapped");
//     console.log("[PROMO] Service scope:", banner.service_scope);

//     if (!banner.offer_percentage || banner.offer_percentage <= 0) {
//       return;
//     }

//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       if (session?.user) {
//         // Check for specific banner reuse
//         const { count: bannerCount } = await supabase
//           .from("bookings")
//           .select("id", { count: "exact", head: true })
//           .eq("user_id", session.user.id)
//           .eq("promotional_banner_id", banner.id)
//           .eq("payment_verified", true)
//           .ilike("payment_status", "paid");

//         if (bannerCount && bannerCount > 0) {
//           showToast("This offer has already been used.", "info");
//           return;
//         }

//         // Check for NEW_USER eligibility if banner is for new users
//         // if (banner.customer_type === "new") {
//         //   const { count: totalPaidCount } = await supabase
//         //     .from("bookings")
//         //     .select("id", { count: "exact", head: true })
//         //     .eq("user_id", session.user.id)
//         //     .eq("payment_verified", true)
//         //     .ilike("payment_status", "paid");

//         //   if (totalPaidCount && totalPaidCount > 0) {
//         //     showToast("This offer is for new users only.", "info");
//         //     // If they have a stale NEW_USER claim locally, clear it since they are no longer eligible
//         //     const existing = await getClaimedOffer();
//         //     if (existing && existing.type === "NEW_USER") {
//         //       await clearClaimedOffer();
//         //     }
//         //     return;
//         //   }
//         // }

//         // Check NEW_USER campaign eligibility
// if (banner.customer_type === "new") {
//   const userCreatedAt = new Date(session.user.created_at);

//   const offerStart = banner.start_date
//     ? new Date(banner.start_date)
//     : null;

//   const offerEnd = banner.end_date
//     ? new Date(banner.end_date)
//     : null;

//   const signupWithinCampaign =
//     offerStart &&
//     offerEnd &&
//     !Number.isNaN(userCreatedAt.getTime()) &&
//     !Number.isNaN(offerStart.getTime()) &&
//     !Number.isNaN(offerEnd.getTime()) &&
//     userCreatedAt >= offerStart &&
//     userCreatedAt <= offerEnd;

//   console.log(
//     `[PROMO] NEW USER campaign check | ` +
//     `signup:${userCreatedAt.toISOString()} | ` +
//     `start:${offerStart?.toISOString()} | ` +
//     `end:${offerEnd?.toISOString()} | ` +
//     `eligible:${signupWithinCampaign}`
//   );

//   // User did not register during this campaign
//   if (!signupWithinCampaign) {
//     showToast(
//       "This offer is only available to users who joined during the offer period.",
//       "info"
//     );

//     const existing = await getClaimedOffer();

//     if (existing && existing.type === "NEW_USER") {
//       await clearClaimedOffer();
//     }

//     return;
//   }

//   // User must also have NO previous paid booking
//   const { count: totalPaidCount } = await supabase
//     .from("bookings")
//     .select("id", { count: "exact", head: true })
//     .eq("user_id", session.user.id)
//     .eq("payment_verified", true)
//     .ilike("payment_status", "paid");

//   if (totalPaidCount && totalPaidCount > 0) {
//     showToast("This offer is for new users only.", "info");

//     const existing = await getClaimedOffer();

//     if (existing && existing.type === "NEW_USER") {
//       await clearClaimedOffer();
//     }

//     return;
//   }
// }
//       }

//       const existingClaim = await getClaimedOffer();
//       console.log("[PROMO] Existing claimed offer:", existingClaim);

//       if (existingClaim) {
//         console.log("[COUPON STEP 8] Existing claim:", existingClaim);

//         if (existingClaim.bannerId === banner.id) {
//           // It's the same banner. Do not return early.
//           // Allow the flow to continue so the service selection modal opens.
//           console.log("[PROMO] Same banner already claimed locally, proceeding to service selection.");
//         } else if (existingClaim.type === "GENERIC_OFFER") {
//           // Preserve generic offers
//           showToast("An offer is already claimed.", "info");
//           return;
//         } else {
//           // Different banner or stale claim -> clear it to allow the new one
//           console.log("[COUPON STEP 8] Clearing different/stale claim to allow new banner.");
//           await clearClaimedOffer();
//         }
//       }

//       if (banner.service_scope === "selected") {
//         setActivePromoBanner(banner);
//         setLoadingPromoServices(true);
//         setShowServiceSelectModal(true);
//         setSelectedPromoServiceId(null);

//         console.log("[PROMO] Fetching services for banner:", banner.id);
//         const { data: svcRels } = await supabase
//           .from("promotional_banner_services")
//           .select("service_id")
//           .eq("banner_id", banner.id);

//         if (svcRels && svcRels.length > 0) {
//           const serviceIds = svcRels.map(r => r.service_id);
//           console.log("[PROMO] Promotional service IDs:", serviceIds);
//           const { data: svcData } = await supabase
//             .from("services")
//             .select("id, title")
//             .in("id", serviceIds);

//           if (svcData) {
//             console.log("[PROMO] Services displayed:", svcData);
//             setPromoBannerServices(svcData);
//           }
//         }
//         setLoadingPromoServices(false);
//       } else {
//         const claimType = banner.customer_type === "new" ? "NEW_USER" : "PROMOTIONAL_BANNER";
//         console.log("[COUPON STEP 8] Banner customer_type:", banner.customer_type);
//         console.log("[COUPON STEP 8] Claim type:", claimType);
//         console.log("[COUPON STEP 8] Offer percentage:", banner.offer_percentage);

//         const claimObject: any = {
//           type: claimType,
//           bannerId: banner.id,
//           offerPercentage: banner.offer_percentage,
//           claimedAt: new Date().toISOString(),
//         };
//         console.log("[PROMO] Final claim:", claimObject);
//         await setClaimedOffer(claimObject);
//         console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
//         console.log("[COUPON STEP 3] New user claim created:", claimObject);
//         console.log("[COUPON STEP 3] New claim type:", claimObject.type);
//         showToast(`Offer Claimed! ${banner.offer_percentage}% discount is ready for your booking.`, "success");
//       }
//     } catch (e) {
//       console.error("Error claiming banner offer:", e);
//       showToast("Failed to claim offer. Please try again.", "error");
//     }
//   }, [showToast]);

//   const handleSelectedServiceClaim = async () => {
//     if (!selectedPromoServiceId || !activePromoBanner) return;

//     const selectedSvc = promoBannerServices.find(s => s.id === selectedPromoServiceId);
//     if (!selectedSvc) return;

//     console.log("[PROMO] Selected service:", selectedSvc);

//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       // if (session?.user) {
//       //   const { count } = await supabase
//       //     .from("bookings")
//       //     .select("*", { count: "exact", head: true })
//       //     .eq("user_id", session.user.id)
//       //     .eq("promotional_banner_id", activePromoBanner.id)
//       //     .eq("payment_status", "paid")
//       //     .eq("payment_verified", true);

//       //   if (count && count > 0) {
//       //     showToast("Offer already used.", "info");
//       //     setShowServiceSelectModal(false);
//       //     return;
//       //   }
//       // }

//       if (session?.user) {
//   const { count } = await supabase
//     .from("bookings")
//     .select("*", { count: "exact", head: true })
//     .eq("user_id", session.user.id)
//     .eq("promotional_banner_id", activePromoBanner.id)
//     .eq("payment_status", "paid")
//     .eq("payment_verified", true);

//   if (count && count > 0) {
//     showToast("Offer already used.", "info");
//     setShowServiceSelectModal(false);
//     return;
//   }

//   // Check NEW_USER campaign eligibility
//   if (activePromoBanner.customer_type === "new") {
//     const userCreatedAt = new Date(session.user.created_at);

//     const offerStart = activePromoBanner.start_date
//       ? new Date(activePromoBanner.start_date)
//       : null;

//     const offerEnd = activePromoBanner.end_date
//       ? new Date(activePromoBanner.end_date)
//       : null;

//     const signupWithinCampaign =
//       offerStart &&
//       offerEnd &&
//       !Number.isNaN(userCreatedAt.getTime()) &&
//       !Number.isNaN(offerStart.getTime()) &&
//       !Number.isNaN(offerEnd.getTime()) &&
//       userCreatedAt >= offerStart &&
//       userCreatedAt <= offerEnd;

//     console.log(
//       `[PROMO] Selected service NEW USER check | ` +
//       `signup:${userCreatedAt.toISOString()} | ` +
//       `start:${offerStart?.toISOString()} | ` +
//       `end:${offerEnd?.toISOString()} | ` +
//       `eligible:${signupWithinCampaign}`
//     );

//     if (!signupWithinCampaign) {
//       showToast(
//         "This offer is only available to users who joined during the offer period.",
//         "info"
//       );

//       setShowServiceSelectModal(false);
//       return;
//     }

//     // Also make sure the user has never completed a paid booking
//     const { count: totalPaidCount } = await supabase
//       .from("bookings")
//       .select("id", { count: "exact", head: true })
//       .eq("user_id", session.user.id)
//       .eq("payment_verified", true)
//       .ilike("payment_status", "paid");

//     if (totalPaidCount && totalPaidCount > 0) {
//       showToast("This offer is for new users only.", "info");

//       setShowServiceSelectModal(false);
//       return;
//     }
//   }
// }

//       console.log("[PROMO] Claiming selected service offer:", selectedSvc.title);
//       const claimType = activePromoBanner.customer_type === "new" ? "NEW_USER" : "PROMOTIONAL_BANNER";
//       console.log("[COUPON STEP 8] Banner customer_type:", activePromoBanner.customer_type);
//       console.log("[COUPON STEP 8] Claim type:", claimType);
//       console.log("[COUPON STEP 8] Offer percentage:", activePromoBanner.offer_percentage);

//       const claimObject: any = {
//         type: claimType,
//         bannerId: activePromoBanner.id,
//         serviceId: selectedSvc.id,
//         serviceTitle: selectedSvc.title,
//         offerPercentage: activePromoBanner.offer_percentage ?? 0,
//         claimedAt: new Date().toISOString(),
//       };

//       await setClaimedOffer(claimObject);
//       console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
//       console.log("[COUPON STEP 3] New user claim created:", claimObject);
//       console.log("[COUPON STEP 3] New claim type:", claimObject.type);

//       setShowServiceSelectModal(false);
//       console.log("[PROMO] Claim successful");
//       showToast(`Offer Claimed! ${activePromoBanner.offer_percentage}% discount is ready for your booking.`, "success");
//     } catch (e) {
//       console.error("Error claiming selected service offer:", e);
//       showToast("Failed to claim offer. Please try again.", "error");
//     }
//   };

//   const fetchHeroBanners = useCallback(async () => {
//     const { data, error } = await supabase
//       .from("hero_banners")
//       .select("image_path")
//       .eq("is_active", true)
//       .order("priority", { ascending: true });

//     const fallbackBanners: ImageSourcePropType[] = [
//       require("../../assets/images/1.png"),
//       require("../../assets/images/2.png"),
//       require("../../assets/images/3.png"),
//     ];

//     if (error) {
//       setHeroBanners(fallbackBanners);
//       return;
//     }

//     if (data && data.length > 0) {
//       const bannerUrls = data.map(
//         (banner) => ({ uri: `${SUPABASE_URL}/storage/v1/object/public/hero-images/${banner.image_path}` })
//       );
//       setHeroBanners(bannerUrls);
//       return;
//     }
//     setHeroBanners(fallbackBanners);
//   }, []);

//   // ✅ Fetch promotional banners with eligibility checks

// const fetchPromotionalBanners = useCallback(async () => {
//   const { data, error } = await supabase
//     .from("promotional_banners")
//     .select("*")
//     .eq("is_active", true)
//     .order("display_order", { ascending: true });

//   if (error) {
//     console.log("Promotional Banners error:", error);
//     return;
//   }

//   if (data) {
//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;

//             // ✅ Fetch banner IDs the user has already CONSUMED.
//       // A banner is consumed only when a booking that used it reaches COMPLETED.
//       const consumedBannerIds = new Set<string>();
//       if (userId) {
//         const { data: usedRows, error: usedError } = await supabase
//           .from("bookings")
//           .select("promotional_banner_id, work_status")
//           .eq("user_id", userId)
//           .not("promotional_banner_id", "is", null);

//         console.log("[Banner] raw used rows:", usedRows, "err:", usedError);

//         if (!usedError && usedRows) {
//           usedRows.forEach((row: any) => {
//             const ws = String(row.work_status || "").trim().toUpperCase();
//             if (ws === "COMPLETED" && row.promotional_banner_id) {
//               consumedBannerIds.add(row.promotional_banner_id);
//             }
//           });
//         }
//       }

//       console.log("[Banner] consumedBannerIds:", Array.from(consumedBannerIds));

//       let customerPincode: string | null = null;
//       let customerHubIds: string[] = [];

//       try {
//         const locResult = await LocationService.getSelectedLocation();
//         if (locResult && locResult.postalCode) {
//           customerPincode = locResult.postalCode;
//         }

//         if (customerPincode) {
//           const { data: hubData } = await supabase
//             .from("hub_locations")
//             .select("id")
//             .eq("pincode", customerPincode);

//           if (hubData) {
//             customerHubIds = hubData.map(h => h.id);
//           }
//         }
//       } catch (e) {
//         console.log("Error resolving customer location:", e);
//       }

//       const { data: bannerLocations } = await supabase
//         .from("promotional_banner_locations")
//         .select("banner_id, location_id");

//       const bannerLocMap: Record<string, string[]> = {};
//       if (bannerLocations) {
//         bannerLocations.forEach(bl => {
//           if (!bannerLocMap[bl.banner_id]) {
//             bannerLocMap[bl.banner_id] = [];
//           }
//           bannerLocMap[bl.banner_id].push(bl.location_id);
//         });
//       }

//       const { data: bannerServices } = await supabase
//         .from("promotional_banner_services")
//         .select("banner_id, service_id");

//       const bannerSvcMap: Record<string, string[]> = {};
//       if (bannerServices) {
//         bannerServices.forEach(bs => {
//           if (!bannerSvcMap[bs.banner_id]) {
//             bannerSvcMap[bs.banner_id] = [];
//           }
//           bannerSvcMap[bs.banner_id].push(bs.service_id);
//         });
//       }

//       const currentServiceId: string | null = null;

//       console.log("=== BANNER ELIGIBILITY CHECK ===");
//       console.log("User ID:", userId);
//       console.log("Consumed Banner IDs:", Array.from(consumedBannerIds));
//       console.log("Customer Pincode:", customerPincode);      console.log("Resolved Hub IDs:", customerHubIds);
//       console.log("Current Service ID:", currentServiceId);

//             const eligibleBanners = data.filter(banner => {
//         // 1. Hide if this user has already consumed THIS banner
//         if (consumedBannerIds.has(banner.id)) {
//           console.log(`Banner ${banner.id} hidden — already consumed by user.`);
//           return false;
//         }

//         // 2. Customer type — no longer tied to any global count.
//         // "new" and "everyone" always eligible until consumed.
//         // "existing" always eligible too (you can tighten this later).
//         // let customerEligible = true;
//         // if (banner.customer_type === "new") {
//         //   customerEligible = true;
//         // } else if (banner.customer_type === "existing") {
//         //   customerEligible = true;
//         // } else if (!banner.customer_type || banner.customer_type === "everyone") {
//         //   customerEligible = true;
//         // }

//         // 2. Customer type + signup date eligibility
// let customerEligible = true;

// if (banner.customer_type === "new") {
//   // New-user campaign:
//   // User must have signed up during this banner's campaign period.
//   if (!userId || !session?.user?.created_at) {
//     customerEligible = false;

//     console.log(
//       `[Banner] ${banner.id} hidden — no authenticated user/signup date.`
//     );
//   } else {
//     const userCreatedAt = new Date(session.user.created_at);
//     const offerStart = banner.start_date
//       ? new Date(banner.start_date)
//       : null;
//     const offerEnd = banner.end_date
//       ? new Date(banner.end_date)
//       : null;

//     if (
//       !offerStart ||
//       !offerEnd ||
//       Number.isNaN(userCreatedAt.getTime()) ||
//       Number.isNaN(offerStart.getTime()) ||
//       Number.isNaN(offerEnd.getTime())
//     ) {
//       customerEligible = false;

//       console.log(
//         `[Banner] ${banner.id} hidden — invalid campaign dates or signup date.`
//       );
//     } else {
//       customerEligible =
//         userCreatedAt >= offerStart &&
//         userCreatedAt <= offerEnd;

//       console.log(
//         `[Banner] NEW USER date check | ` +
//         `signup:${userCreatedAt.toISOString()} | ` +
//         `start:${offerStart.toISOString()} | ` +
//         `end:${offerEnd.toISOString()} | ` +
//         `eligible:${customerEligible}`
//       );
//     }
//   }
// } else if (banner.customer_type === "existing") {
//   customerEligible = true;
// } else if (
//   !banner.customer_type ||
//   banner.customer_type === "everyone"
// ) {
//   customerEligible = true;
// }

//         // 3. Location check (unchanged)
//         let locationEligible = false;
//         if (!banner.pincode_scope || banner.pincode_scope === "all") {
//           locationEligible = true;
//         } else if (banner.pincode_scope === "selected") {
//           const allowedLocs = bannerLocMap[banner.id] || [];
//           locationEligible = customerHubIds.some(hubId => allowedLocs.includes(hubId));
//         }

//         const finalEligible = customerEligible && locationEligible;

//         console.log(
//           `Banner ${banner.id} | consumed:${consumedBannerIds.has(banner.id)} | CustType:${banner.customer_type}(${customerEligible}) | LocScope:${banner.pincode_scope}(${locationEligible}) | Final:${finalEligible}`
//         );
//         return finalEligible;
//       });
//       console.log("================================");
//       setPromotionalBanners(eligibleBanners);
//     } catch (err) {
//       console.error("Error evaluating banner eligibility:", err);
//       setPromotionalBanners(data);
//     }
//   }
// }, []);

//   const fetchPopups = useCallback(async () => {
//     if (hasShownPopupThisSession) return;

//     const { data: popupData } = await supabase
//       .from("app_popups")
//       .select("*")
//       .eq("is_active", true);

//     const { data: offersData } = await supabase
//       .from("offers")
//       .select("*")
//       .eq("is_offer_enabled", true);

//     if (popupData && popupData.length > 0) {
//       setAppPopups(popupData);
//     }

//     if (offersData && offersData.length > 0) {
//       setActiveOffers(offersData);
//     }

//     if (popupData && popupData.length > 0) {
//       setPopupType("APP_POPUP");
//       setShowPopup(true);
//       hasShownPopupThisSession = true;
//     } else if (offersData && offersData.length > 0) {
//       setPopupType("OFFERS");
//       setShowPopup(true);
//       hasShownPopupThisSession = true;
//     }
//   }, []);

//   useEffect(() => {
//     const loadAll = async () => {
//       try {
//         await Promise.all([fetchMainCategories(), fetchServices()]);
//         await Promise.all([fetchHeroBanners(), fetchPromotionalBanners(), fetchPopups()]);
//         await checkWelcomeReward();
//         await checkSignupOfferReward();
//       } catch (err) {
//         console.error("Home load error:", err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     // Wait for navigation transition to finish before fetching
//     const interactionPromise = InteractionManager.runAfterInteractions(() => {
//       loadAll();
//     });

//     return () => interactionPromise.cancel();
//   }, [fetchServices, fetchHeroBanners, fetchPromotionalBanners, fetchPopups, fetchMainCategories, checkWelcomeReward, checkSignupOfferReward]);

//   // 👇👇👇 ADD THE FOCUS BLOCK HERE 👇👇👇
//   useFocusEffect(
//     useCallback(() => {
//       console.log("[Banner Focus] Home focused → refreshing banners");
//       fetchPromotionalBanners();

//       const interval = setInterval(() => {
//         console.log("[Banner Poll] 30s polling refresh");
//         fetchPromotionalBanners();
//       }, 30_000);

//       return () => clearInterval(interval);
//     }, [fetchPromotionalBanners])
//   );

//   // ⬇️⬇️⬇️ ADD THE REALTIME USEEFFECT HERE ⬇️⬇️⬇️
//   useEffect(() => {
//     let subscription: any = null;
//     let isCancelled = false;

//     const setupRealtime = async () => {
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;

//       if (!userId || isCancelled) return;

//       console.log("[Banner Realtime] Subscribing for user:", userId);

//       subscription = supabase
//         .channel(`banner-bookings-${userId}`)
//         .on(
//           "postgres_changes",
//           {
//             event: "UPDATE",
//             schema: "public",
//             table: "bookings",
//             filter: `user_id=eq.${userId}`,
//           },
//           (payload: any) => {
//             const newStatus = String(payload.new?.work_status || "").toUpperCase();
//             const oldStatus = String(payload.old?.work_status || "").toUpperCase();
//             const bannerId = payload.new?.promotional_banner_id;

//             console.log(
//               "[Banner Realtime] Booking updated:",
//               payload.new?.id,
//               `${oldStatus} → ${newStatus}`,
//               "bannerId:",
//               bannerId
//             );

//             if (newStatus === "COMPLETED" && oldStatus !== "COMPLETED" && bannerId) {
//               console.log("[Banner Realtime] Banner booking completed → refreshing banners...");
//               fetchPromotionalBanners();
//             }
//           }        )
//         .subscribe((status) => {
//           console.log("[Banner Realtime] Subscription status:", status);
//         });
//     };

//     setupRealtime();

//     return () => {
//       isCancelled = true;
//       if (subscription) {
//         console.log("[Banner Realtime] Unsubscribing");
//         supabase.removeChannel(subscription);
//       }
//     };
//   }, [fetchPromotionalBanners]);
//   // ⬆️⬆️⬆️ END OF REALTIME USEEFFECT ⬆️⬆️⬆️
//   const onRefresh = async () => {
//     setRefreshing(true);
//     await Promise.all([fetchMainCategories(), fetchServices(), fetchHeroBanners(), fetchPromotionalBanners(), fetchPopups()]);
//     setRefreshing(false);
//   };

//   const tabs = useMemo(() => {
//     const categoryMap = new Map<string, number>();

//     // Filter services by active main category
//     const filteredServices = activeMainCategory
//       ? services.filter(s => s.main_category_id === activeMainCategory)
//       : services;

//     filteredServices.forEach((s) => {
//       if (s.service_type && !categoryMap.has(s.service_type)) {
//         categoryMap.set(s.service_type, s.category_order ?? 999);
//       }
//     });

//     const sorted = Array.from(categoryMap.entries()).sort((a, b) => a[1] - b[1]);

//     const result = sorted.map(([type]) => ({
//       label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//       value: type,
//     }));

//     if (result.length > 0) {
//       return [{ label: t("home.allServices"), value: "ALL" }, ...result];
//     }
//     return result;
//   }, [services, t, activeMainCategory]);

//   // Sync activeCategory when tabs change
//   useEffect(() => {
//     if (tabs.length > 0) {
//       const exists = tabs.find(t => t.value === activeCategory);
//       if (!exists) setActiveCategory(tabs[0].value);
//     }
//   }, [tabs, activeCategory]);

//   // ✅ Get unique sub-categories for the bottom sheet
//   const subCategories = useMemo(() => {
//     if (!selectedMainCategoryForSheet) return [];

//     // Use a map to track unique types AND their first found icon
//     const typeMap = new Map<string, { label: string, value: string, icon: string | null, order?: number }>();

//     services
//       .filter(s => s.main_category_id === selectedMainCategoryForSheet.id)
//       .forEach(s => {
//         if (s.service_type) {
//           const type = s.service_type;
//           const existing = typeMap.get(type);

//           // If we haven't found this type yet, OR if we found it but it didn't have an icon and this one does
//           if (!existing || (!existing.icon && s.category_icon_url)) {
//             typeMap.set(type, {
//               label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//               value: type,
//               icon: s.category_icon_url || existing?.icon || null,
//               order: s.category_order ?? existing?.order ?? 9999
//             });
//           }
//         }
//       });

//     const result = Array.from(typeMap.values());

//     // Add 4 specific containers for Insta Help if they don't exist
//     if (selectedMainCategoryForSheet.name === "Insta Help") {
//       const instaItems = [
//         "Kitchen Utensil Cleaning",
//         "Clothes Ironing",
//         "Clothes Folding",
//         "Floor Mopping"
//       ];

//       instaItems.forEach(label => {
//         if (!result.some(r => r.label === label)) {
//           result.push({
//             label,
//             value: label.toUpperCase().replace(/\s+/g, "_"),
//             icon: null,
//             order: 9999
//           });
//         }
//       });
//     }

//     result.sort((a, b) => {
//       const orderA = a.order ?? 9999;
//       const orderB = b.order ?? 9999;
//       if (orderA !== orderB) return orderA - orderB;
//       return a.label.localeCompare(b.label);
//     });

//     return result;
//   }, [services, selectedMainCategoryForSheet]);

//   // ✅ New hook to precalculate all subcategories for all main categories to render on HomeScreen
//   const allSubCategoriesByMainCategory = useMemo(() => {
//     const result = new Map<string, { label: string, value: string, icon: string | null, order?: number }[]>();

//     mainCategories.forEach(mainCat => {
//       const typeMap = new Map<string, { label: string, value: string, icon: string | null, order?: number }>();

//       services
//         .filter(s => s.main_category_id === mainCat.id)
//         .forEach(s => {
//           if (s.service_type) {
//             const type = s.service_type;
//             const existing = typeMap.get(type);

//             if (!existing || (!existing.icon && s.category_icon_url)) {
//               typeMap.set(type, {
//                 label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//                 value: type,
//                 icon: s.category_icon_url || existing?.icon || null,
//                 order: s.category_order ?? existing?.order ?? 9999
//               });
//             }
//           }
//         });

//       const catSubs = Array.from(typeMap.values());

//       if (mainCat.name === "Insta Help" || mainCat.name === "Express Home Cleaning") {
//         const instaItems = [
//           "Kitchen Utensil Cleaning",
//           "Clothes Ironing",
//           "Clothes Folding",
//           "Floor Mopping"
//         ];

//         instaItems.forEach(label => {
//           if (!catSubs.some(r => r.label === label)) {
//             catSubs.push({
//               label,
//               value: label.toUpperCase().replace(/\s+/g, "_"),
//               icon: null,
//               order: 9999
//             });
//           }
//         });
//       }

//       catSubs.sort((a, b) => {
//         const orderA = a.order ?? 9999;
//         const orderB = b.order ?? 9999;
//         if (orderA !== orderB) return orderA - orderB;
//         return a.label.localeCompare(b.label);
//       });

//       result.set(mainCat.id, catSubs);
//     });

//     return result;
//   }, [mainCategories, services]);

//   const getServicesForCategory = useCallback(
//     (categoryValue: string) => {
//       const search = (searchText ?? "").trim().toLowerCase();
//       return services.filter((service) => {
//         // Must match active Main Category if one is selected
//         if (activeMainCategory && service.main_category_id !== activeMainCategory) return false;

//         const matchesCategory = categoryValue === "ALL" || service.service_type === categoryValue;
//         if (!matchesCategory) return false;
//         if (search.length === 0) return true;

//         const title = (service.title ?? "").toLowerCase();
//         const type = (service.service_type ?? "").toLowerCase();

//         if (title.includes(search) || type.includes(search)) return true;
//         if (search.length > 3 && getLevenshteinDistance(search, type) <= 2) return true;
//         return false;
//       }).sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
//     },
//     [services, searchText, activeMainCategory]
//   );

//   const handleCategoryChange = useCallback(
//     (value: string) => {
//       setActiveCategory(value);
//       const idx = tabs.findIndex((t) => t.value === value);
//       if (idx >= 0 && pagerRef.current) {
//         isProgrammaticScroll.current = true;
//         pagerRef.current.scrollToIndex({ index: idx, animated: true });
//         setTimeout(() => { isProgrammaticScroll.current = false; }, 400);
//       }
//     },
//     [tabs]
//   );

//   const onPagerScrollEnd = useCallback(
//     (e: any) => {
//       if (isProgrammaticScroll.current) return;
//       const idx = Math.round(e.nativeEvent.contentOffset.x / width);
//       if (tabs[idx]) setActiveCategory(tabs[idx].value);
//     },
//     [tabs]
//   );

//   const renderCategoryPage = useCallback(
//     ({ item: tab }: { item: { label: string; value: string } }) => {
//       const pageServices = getServicesForCategory(tab.value);
//       return (
//         <View style={{ width }}>
//           {pageServices.length === 0 ? (
//             <View style={{ marginTop: 60, alignItems: "center" }}>
//               <Ionicons name="search-outline" size={40} color={theme.textMuted} />
//               <Text style={{ marginTop: 12, color: theme.textMuted, fontSize: 16 }}>{t("home.noResults")}</Text>
//             </View>
//           ) : (
//             <FlatList
//               data={pageServices}
//               keyExtractor={(s) => s.id}
//               scrollEnabled={false}
//               numColumns={2}
//               columnWrapperStyle={{ gap: 12, paddingHorizontal: 12 }}
//               renderItem={({ item }) => (
//                 <ServiceCard service={item} onPress={() => navigation.navigate("ServiceDetail", { service: item })} />
//               )}
//               contentContainerStyle={{ paddingBottom: 16 }}
//               onContentSizeChange={(_, h) => {
//                 if (measuredHeights[tab.value] !== h) {
//                   setMeasuredHeights((prev) => ({ ...prev, [tab.value]: h }));
//                 }
//               }}
//             />
//           )}
//         </View>
//       );
//     },
//     [getServicesForCategory, navigation, t, theme, measuredHeights]
//   );

//   const activeCategoryServices = getServicesForCategory(activeCategory);
//   const CARD_ROW_HEIGHT = 320; // Safe fallback height to prevent any layout cutoffs
//   const serviceRows = Math.max(1, Math.ceil(activeCategoryServices.length / 2));
//   const pagerHeight = activeCategoryServices.length === 0
//     ? 150
//     : (measuredHeights[activeCategory] || (serviceRows * CARD_ROW_HEIGHT));

//   // // Auto-slide effect
//   // useEffect(() => {
//   //   if (heroBanners.length <= 1) return;
//   //   const interval = setInterval(() => {
//   //     if (!isUserSwiping) {
//   //       setCurrentSlide((prev) => {
//   //         const next = (prev + 1) % heroBanners.length;
//   //         sliderRef.current?.scrollToIndex({ index: next, animated: true });
//   //         return next;
//   //       });
//   //     }
//   //   }, 4000);
//   //   return () => clearInterval(interval);
//   // }, [heroBanners.length, isUserSwiping]);

//     // ✅ Auto-advance the APP_POPUP carousel every 3 seconds
//   useEffect(() => {
//     if (!showPopup || popupType !== "APP_POPUP" || appPopups.length <= 1) return;

//     const interval = setInterval(() => {
//       setPopupIndex((prev) => {
//         const next = (prev + 1) % appPopups.length;
//         popupSliderRef.current?.scrollToIndex({ index: next, animated: true });
//         return next;
//       });
//     }, 1500); // 3 seconds per slide

//     return () => clearInterval(interval);
//   }, [showPopup, popupType, appPopups.length]);

//   const navigateToExpressCleaning = useCallback(() => {
//     // Check if it's a specific service
//     const expressService = services.find(s => s.title?.toLowerCase().includes("express"));
//     if (expressService) {
//       navigation.navigate("ServiceDetail", { service: expressService });
//       return;
//     }

//     // Check if it's a main category
//     const expressCategory = mainCategories.find(c => c.name.toLowerCase().includes("express"));
//     if (expressCategory) {
//       const subs = allSubCategoriesByMainCategory.get(expressCategory.id) || [];
//       navigation.navigate("CategoryServices", {
//         mainCategoryName: expressCategory.name,
//         mainCategoryId: expressCategory.id,
//         subCategories: subs
//       });
//       return;
//     }

//     // Fallback
//     scrollRef.current?.scrollTo({ y: servicesY || 0, animated: true });
//   }, [services, mainCategories, allSubCategoriesByMainCategory, navigation, servicesY]);

//   return (
//     <View style={{ flex: 1, backgroundColor: theme.background }}>
//       <SafeAreaView style={{ backgroundColor: "#FFC928", flex: 0 }} edges={["top"]} />
//       <StatusBar barStyle="dark-content" backgroundColor="#FFC928" />

//         <ScrollView
//           ref={scrollRef}
//           onScroll={(e) => setShowGoUp(e.nativeEvent.contentOffset.y > 200)}
//           scrollEventThrottle={16}

//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={onRefresh}
//               tintColor={theme.primary}
//               colors={[theme.primary]}
//               progressBackgroundColor={theme.background}
//             />
//           }
//           contentContainerStyle={[{ backgroundColor: theme.background }, bottomNavPadding]}
//         >
//           {/* 1. Header (Logo + Search) */}
//           <Header />

//           {/* 2. Hero Slider */}
//           <HomeHero onBookNow={navigateToExpressCleaning} />

//           {/* New User Promo Banner (Matching Website Image 1) */}
//           <PromotionalBannerSlider banners={promotionalBanners} theme={theme} onBannerPress={handleBannerPress} />

//           {/* 3. Main Category Grid (Explore all services) */}
//           {mainCategories.length > 0 && (
//             <View style={styles.gridContainer} onLayout={(e) => setServicesY(e.nativeEvent.layout.y)}>
//               <View style={styles.grid}>
//                 {mainCategories.map((mainCat) => (
//                   <Pressable
//                     key={mainCat.id}
//                     style={styles.gridItem}
//                     onPress={() => {
//                       const subs = allSubCategoriesByMainCategory.get(mainCat.id) || [];
//                       navigation.navigate("CategoryServices", {
//                         mainCategoryName: mainCat.name,
//                         mainCategoryId: mainCat.id,
//                         subCategories: subs
//                       });
//                     }}
//                   >
//                     {({ pressed }) => (
//                       <>
//                         <View style={[styles.gridIconContainer, pressed && styles.gridItemActive]}>
//                           {mainCat.icon_url ? (
//                             <Image source={{ uri: mainCat.icon_url }} style={styles.gridIcon} contentFit="contain" />
//                           ) : (
//                             <Ionicons name="apps-outline" size={32} color={theme.primary} />
//                           )}
//                         </View>
//                         <Text style={[styles.gridLabel, { color: theme.text }]} numberOfLines={2}>
//                           {mainCat.name}
//                         </Text>
//                       </>
//                     )}
//                   </Pressable>
//                 ))}
//               </View>
//             </View>
//           )}

//           {/* 6. Why Choose Us Section */}
//           <WhyChooseUs onBookNow={navigateToExpressCleaning} />
//         </ScrollView>

//       {/* Popups (Festive & Offers) */}
//       <Modal visible={showPopup && !!popupType} transparent animationType="fade" onRequestClose={() => setShowPopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => {
//           if (popupType === "APP_POPUP" && activeOffers.length > 0) {
//             setPopupType("OFFERS");
//           } else {
//             setShowPopup(false);
//           }
//         }}>
//           <AnimatedGradientBorder borderRadius={20} borderWidth={2} animationSpeed={3} style={{ width: popupType === "APP_POPUP" ? POPUP_WIDTH : "90%" }}>
//             <Pressable onPress={(e) => e.stopPropagation()} style={[popupStyles.container, { backgroundColor: theme.background }]}>
//               <Pressable style={popupStyles.closeBtn} onPress={() => {
//                 if (popupType === "APP_POPUP" && activeOffers.length > 0) {
//                   setPopupType("OFFERS");
//                 } else {
//                   setShowPopup(false);
//                 }
//               }}>
//                 <Ionicons name="close" size={22} color="#fff" />
//               </Pressable>

//               {popupType === "APP_POPUP" ? (
//                 <View>
//                   <FlatList
//                     ref={popupSliderRef}
//                     data={appPopups}
//                     horizontal
//                     pagingEnabled
//                     showsHorizontalScrollIndicator={false}
//                     onMomentumScrollEnd={(e) => setPopupIndex(Math.round(e.nativeEvent.contentOffset.x / POPUP_WIDTH))}
//                     renderItem={({ item }) => (
//                       <View style={{ width: POPUP_WIDTH }}>
//                         {item.image_url ? <Image source={{ uri: item.image_url }} style={popupStyles.appImage} /> : <View style={[popupStyles.appImage, { backgroundColor: theme.surfaceVariant }]} />}
//                         <View style={popupStyles.appContent}>
//                           <Text style={[popupStyles.appTitle, { color: theme.text }]}>{item.title}</Text>
//                           {item.description && <Text style={[popupStyles.appDesc, { color: theme.textLight }]}>{item.description}</Text>}
//                         </View>
//                       </View>
//                     )}
//                   />
//                   {appPopups.length > 1 && (
//                     <View style={popupStyles.dotsRow}>
//                       {appPopups.map((_, i) => <View key={i} style={[popupStyles.pDot, i === popupIndex && { backgroundColor: theme.primary, width: 18 }]} />)}
//                     </View>
//                   )}
//                 </View>
//               ) : (
//                 <View style={popupStyles.offersView}>
//                   <View style={[popupStyles.offHeader, { backgroundColor: theme.primary }]}>
//                     <Text style={popupStyles.offHeaderText}>🎉 Special Offers</Text>
//                   </View>
//                   {activeOffers.map((off, i) => (
//                     <Pressable
//                       key={i}
//                       style={[popupStyles.offItem, { borderBottomColor: theme.border }]}
//                       onPress={async () => {
//                         setShowPopup(false);
//                         const matchingSvc = services.find((s) => s.title === off.title);
//                         if (matchingSvc) {
//                           await setClaimedOffer({
//                             type: "GENERIC_OFFER",
//                             serviceId: matchingSvc.id,
//                             serviceTitle: matchingSvc.title,
//                             offerPercentage: off.offer_percentage || 40,
//                             offerPrice: (off as any).offer_price || (off as any).fixed_price,
//                             claimedAt: new Date().toISOString(),
//                           });
//                           navigation.navigate("ServiceDetail", { service: matchingSvc });
//                         }
//                       }}
//                     >
//                       <View style={{ flex: 1 }}>
//                         <Text style={popupStyles.offType}>{off.service_type}</Text>
//                         <Text style={[popupStyles.offTitle, { color: theme.text }]}>{off.title}</Text>
//                       </View>
//                       <View style={[popupStyles.offBadge, { backgroundColor: theme.primary + "20", borderColor: theme.primary }]}>
//                         <Text style={{ color: theme.primary, fontWeight: '800' }}>{off.offer_percentage}% OFF</Text>
//                       </View>
//                     </Pressable>
//                   ))}
//                   <Pressable style={[popupStyles.footerBtn, { backgroundColor: theme.primary }]} onPress={() => setShowPopup(false)}><Text style={{ fontWeight: '700' }}>Browse Services</Text></Pressable>
//                 </View>
//               )}
//             </Pressable>
//           </AnimatedGradientBorder>
//         </Pressable>
//       </Modal>

//       {/* Welcome Reward Popup */}
//       <Modal visible={showWelcomePopup} transparent animationType="slide" onRequestClose={() => setShowWelcomePopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowWelcomePopup(false)}>
//           <View style={[popupStyles.welcomeCard, { backgroundColor: theme.background }]}>
//             <View style={popupStyles.rewardIconContainer}>
//               <Ionicons name="gift" size={50} color={COLORS.saffron} />
//             </View>
//             <Text style={[popupStyles.welcomeTitle, { color: theme.text }]}>Welcome Reward! 🎉</Text>
//             <Text style={[popupStyles.welcomeDesc, { color: theme.textLight }]}>
//               Thanks for joining us! Here is your ₹50 reward for using a referral code.
//             </Text>
//             <View style={[popupStyles.couponBox, { backgroundColor: theme.surfaceVariant }]}>
//               <Text style={[popupStyles.couponCodeText, { color: theme.text }]}>{welcomeCoupon}</Text>
//               <TouchableOpacity onPress={() => {
//                 Clipboard.setString(welcomeCoupon);
//                 showToast("Code copied!", "success");
//               }}>
//                 <Ionicons name="copy-outline" size={24} color={theme.primary} />
//               </TouchableOpacity>
//             </View>
//             <TouchableOpacity
//               style={[popupStyles.footerBtn, { backgroundColor: theme.primary, width: '100%', margin: 0, marginTop: 24 }]}
//               onPress={() => setShowWelcomePopup(false)}
//             >
//               <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Great, Thanks!</Text>
//             </TouchableOpacity>
//           </View>
//         </Pressable>
//       </Modal>

//       {/* 40% OFF Post-Signup Service Claim Popup */}
//       <Modal visible={showSignupOfferPopup} transparent animationType="slide" onRequestClose={() => setShowSignupOfferPopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowSignupOfferPopup(false)}>
//           <Pressable onPress={(e) => e.stopPropagation()} style={[popupStyles.signupCard, { backgroundColor: theme.background }]}>

//             {/* Header Row */}
//             <View style={popupStyles.signupHeaderRow}>
//               <View style={[popupStyles.offerBadgeTag, { backgroundColor: COLORS.saffron + "20", borderColor: COLORS.saffron }]}>
//                 <Ionicons name="sparkles" size={16} color={COLORS.saffron} />
//                 <Text style={[popupStyles.offerBadgeText, { color: COLORS.saffron }]}>40% OFF UNLOCKED</Text>
//               </View>
//               <Pressable onPress={() => setShowSignupOfferPopup(false)} style={[popupStyles.iconCloseBtn, { backgroundColor: theme.surfaceVariant || "#F0F0F0" }]}>
//                 <Ionicons name="close" size={20} color={theme.text} />
//               </Pressable>
//             </View>

//             {/* Icon Banner */}
//             <View style={popupStyles.giftIconContainer}>
//               <Ionicons name="sparkles-sharp" size={42} color={COLORS.saffron} />
//             </View>

//             {/* Title */}
//             <Text style={[popupStyles.signupModalTitle, { color: theme.text }]}>
//               Claim Your 40% OFF! 🎉
//             </Text>

//             {/* Selected Service Highlight Box */}
//             <View style={[popupStyles.serviceHighlightCard, { backgroundColor: theme.surfaceVariant || "#F8FAFC", borderColor: theme.primary + "40" }]}>
//               <Text style={[popupStyles.serviceHighlightLabel, { color: theme.textLight }]}>
//                 Selected Service Discount:
//               </Text>
//               <Text style={[popupStyles.serviceHighlightTitle, { color: theme.primary }]}>
//                 {signupOfferInfo?.title || "Selected Service"}
//               </Text>
//               <View style={[popupStyles.discountPill, { backgroundColor: theme.primary }]}>
//                 <Text style={popupStyles.discountPillText}>40% OFF Discount Active</Text>
//               </View>
//             </View>

//             {/* Action Buttons */}
//             <TouchableOpacity
//               style={[popupStyles.signupPrimaryBtn, { backgroundColor: theme.primary, marginTop: 10 }]}
//               onPress={handleGoToSignupService}
//               activeOpacity={0.85}
//             >
//               <Text style={popupStyles.signupPrimaryBtnText}>
//                 Claim Offer
//               </Text>
//               <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
//             </TouchableOpacity>

//             <TouchableOpacity
//               style={[popupStyles.signupSecondaryBtn, { borderColor: theme.border || "#E2E8F0" }]}
//               onPress={() => setShowSignupOfferPopup(false)}
//               activeOpacity={0.7}
//             >
//               <Text style={[popupStyles.signupSecondaryBtnText, { color: theme.textLight }]}>
//                 Browse Services
//               </Text>
//             </TouchableOpacity>
//           </Pressable>
//         </Pressable>
//       </Modal>

//       {/* Promotional Banner Selected Service Modal */}
//       <Modal visible={showServiceSelectModal} transparent animationType="slide" onRequestClose={() => setShowServiceSelectModal(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowServiceSelectModal(false)}>
//           <Pressable onPress={(e) => e.stopPropagation()} style={[sheetStyles.sheetContainer, { backgroundColor: theme.background, position: 'absolute', bottom: 0, width: '100%', padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24 }]}>
//             <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
//               <Text style={{ fontSize: 20, fontWeight: '800', color: theme.text }}>Special Offer</Text>
//               <Pressable onPress={() => setShowServiceSelectModal(false)} style={[popupStyles.iconCloseBtn, { backgroundColor: theme.surfaceVariant || "#F0F0F0" }]}>
//                 <Ionicons name="close" size={20} color={theme.text} />
//               </Pressable>
//             </View>

//             <Text style={{ fontSize: 14, color: theme.textLight, marginBottom: 20 }}>Select a service to use this offer. Only ONE service can be selected.</Text>

//             {loadingPromoServices ? (
//               <View style={{ paddingVertical: 40, alignItems: 'center' }}>
//                 <ActivityIndicator size="large" color={theme.primary} />
//                 <Text style={{ marginTop: 12, color: theme.textLight }}>Loading services...</Text>
//               </View>
//             ) : promoBannerServices.length === 0 ? (
//               <View style={{ paddingVertical: 40, alignItems: 'center' }}>
//                 <Text style={{ color: theme.textLight }}>No services available for this offer.</Text>
//               </View>
//             ) : (
//               <ScrollView style={{ maxHeight: height * 0.4, marginBottom: 20 }}>
//                 {promoBannerServices.map((svc) => {
//                   const isSelected = selectedPromoServiceId === svc.id;
//                   return (
//                     <TouchableOpacity
//                       key={svc.id}
//                       style={{
//                         flexDirection: 'row',
//                         alignItems: 'center',
//                         paddingVertical: 14,
//                         paddingHorizontal: 16,
//                         borderWidth: 1,
//                         borderColor: isSelected ? theme.primary : (theme.border || "#E2E8F0"),
//                         borderRadius: 12,
//                         marginBottom: 10,
//                         backgroundColor: isSelected ? theme.primary + "10" : "transparent"
//                       }}
//                       onPress={() => setSelectedPromoServiceId(svc.id)}
//                       activeOpacity={0.7}
//                     >
//                       <View style={{
//                         width: 20,
//                         height: 20,
//                         borderRadius: 10,
//                         borderWidth: 2,
//                         borderColor: isSelected ? theme.primary : "#CBD5E1",
//                         marginRight: 12,
//                         justifyContent: 'center',
//                         alignItems: 'center'
//                       }}>
//                         {isSelected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary }} />}
//                       </View>
//                       <Text style={{ fontSize: 15, fontWeight: isSelected ? '700' : '500', color: theme.text }}>{svc.title}</Text>
//                     </TouchableOpacity>
//                   );
//                 })}
//               </ScrollView>
//             )}

//             <View style={{ flexDirection: 'row', gap: 12, marginTop: 'auto' }}>
//               <TouchableOpacity
//                 style={{ flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: theme.border || "#E2E8F0", alignItems: 'center', justifyContent: 'center' }}
//                 onPress={() => setShowServiceSelectModal(false)}
//               >
//                 <Text style={{ fontSize: 15, fontWeight: '600', color: theme.textLight }}>Cancel</Text>
//               </TouchableOpacity>
//               <TouchableOpacity
//                 style={{
//                   flex: 1,
//                   paddingVertical: 14,
//                   borderRadius: 14,
//                   backgroundColor: selectedPromoServiceId ? theme.primary : "#E2E8F0",
//                   alignItems: 'center',
//                   justifyContent: 'center'
//                 }}
//                 onPress={handleSelectedServiceClaim}
//                 disabled={!selectedPromoServiceId || loadingPromoServices}
//               >
//                 <Text style={{ fontSize: 15, fontWeight: '700', color: selectedPromoServiceId ? "#FFFFFF" : "#94A3B8" }}>Claim Offer</Text>
//               </TouchableOpacity>
//             </View>
//           </Pressable>
//         </Pressable>
//       </Modal>

//       {/* Floating Go Up Button */}

//       {showGoUp && (
//         <TouchableOpacity
//           style={[goUpStyles.goUpBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
//           onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
//           activeOpacity={0.85}
//         >
//           <Ionicons name="arrow-up" size={24} color={COLORS.saffron} />
//         </TouchableOpacity>
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   center: { flex: 1, justifyContent: "center", alignItems: "center" },
//   homeSearchContainer: {
//     marginHorizontal: 16,
//     marginTop: 16,
//     marginBottom: 8,
//     borderWidth: 1,
//     borderColor: "#E2E8F0",
//     borderRadius: 24,
//     paddingHorizontal: 16,
//     height: 52,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 10,
//     backgroundColor: "#FFFFFF",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.05,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   homeSearchInput: {
//     flex: 1,
//     fontSize: 14,
//     fontWeight: "500",
//   },
//   dots: { position: "absolute", bottom: 12, alignSelf: "center", flexDirection: "row", gap: 6 },
//   dot: { height: 8, borderRadius: 4 },
//   titleRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
//   titleBar: { width: 4, height: 22, backgroundColor: COLORS.saffron, borderRadius: 2 },
//   titleText: { fontSize: 20, fontWeight: "800" },
//   sectionTitle: { fontSize: 18, fontWeight: "700", marginLeft: 16, marginTop: 24, marginBottom: 16 },
//   gridContainer: { paddingHorizontal: 12 },
//   grid: { flexDirection: "row", flexWrap: "wrap" },
//   gridItem: { width: "33.33%", alignItems: "center", marginBottom: 20, paddingHorizontal: 4 },
//   gridItemActive: { opacity: 0.7 },
//   gridIconContainer: {
//     width: "100%",
//     aspectRatio: 1,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 10,
//     backgroundColor: "#F5F7FA",
//     overflow: "hidden", // Ensures image stays within rounded corners
//   },
//   gridIcon: { width: "85%", height: "85%" },
//   gridLabel: { fontSize: 13, fontWeight: "600", textAlign: "center", lineHeight: 18 },
// });

// const popupStyles = StyleSheet.create({
//   overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
//   container: { borderRadius: 20, overflow: "hidden" },
//   closeBtn: { position: "absolute", top: 12, right: 12, zIndex: 20, backgroundColor: "rgba(0,0,0,0.4)", borderRadius: 20, padding: 4 },
//   appImage: { width: "100%", height: 200 },
//   appContent: { padding: 20, alignItems: "center" },
//   appTitle: { fontSize: 18, fontWeight: "800", textAlign: "center" },
//   appDesc: { fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 18 },
//   dotsRow: { flexDirection: "row", justifyContent: "center", paddingBottom: 16, gap: 6 },
//   pDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#ccc" },
//   offersView: { width: "100%" },
//   offHeader: { padding: 16, alignItems: "center" },
//   offHeaderText: { fontSize: 18, fontWeight: "800", color: "#000" },
//   offItem: { flexDirection: "row", padding: 16, borderBottomWidth: 1, alignItems: "center" },
//   offType: { fontSize: 10, color: "#999", fontWeight: "700" },
//   offTitle: { fontSize: 14, fontWeight: "700", marginTop: 2 },
//   offBadge: { padding: 6, borderRadius: 8, borderWidth: 1 },
//   footerBtn: { margin: 16, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
//   welcomeCard: {
//     width: "85%",
//     padding: 24,
//     borderRadius: 24,
//     alignItems: "center",
//     elevation: 5,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.2,
//     shadowRadius: 10,
//   },
//   rewardIconContainer: {
//     width: 80,
//     height: 80,
//     borderRadius: 40,
//     backgroundColor: "rgba(244, 196, 48, 0.15)",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 20,
//   },
//   welcomeTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 10,
//   },
//   welcomeDesc: {
//     fontSize: 14,
//     textAlign: "center",
//     marginBottom: 24,
//     lineHeight: 20,
//   },
//   couponBox: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     width: "100%",
//     padding: 16,
//     borderRadius: 16,
//     borderStyle: "dashed",
//     borderWidth: 2,
//     borderColor: COLORS.saffron,
//   },
//   couponCodeText: {
//     fontSize: 20,
//     fontWeight: "800",
//     letterSpacing: 1,
//   },
//   signupCard: {
//     width: "88%",
//     padding: 22,
//     borderRadius: 24,
//     alignItems: "center",
//     elevation: 8,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.25,
//     shadowRadius: 12,
//   },
//   signupHeaderRow: {
//     width: "100%",
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   offerBadgeTag: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     borderWidth: 1,
//     gap: 6,
//   },
//   offerBadgeText: {
//     fontSize: 12,
//     fontWeight: "800",
//     letterSpacing: 0.5,
//   },
//   iconCloseBtn: {
//     width: 32,
//     height: 32,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   giftIconContainer: {
//     width: 72,
//     height: 72,
//     borderRadius: 36,
//     backgroundColor: "rgba(244, 196, 48, 0.18)",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   signupModalTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 14,
//   },
//   serviceHighlightCard: {
//     width: "100%",
//     padding: 16,
//     borderRadius: 16,
//     borderWidth: 1,
//     alignItems: "center",
//     marginBottom: 14,
//   },
//   serviceHighlightLabel: {
//     fontSize: 12,
//     fontWeight: "600",
//     marginBottom: 4,
//   },
//   serviceHighlightTitle: {
//     fontSize: 18,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 8,
//   },
//   discountPill: {
//     paddingHorizontal: 12,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   discountPillText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "800",
//   },
//   signupModalDesc: {
//     fontSize: 13,
//     textAlign: "center",
//     lineHeight: 19,
//     marginBottom: 20,
//   },
//   signupPrimaryBtn: {
//     flexDirection: "row",
//     width: "100%",
//     paddingVertical: 14,
//     borderRadius: 14,
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: 10,
//     elevation: 2,
//   },
//   signupPrimaryBtnText: {
//     color: "#FFFFFF",
//     fontSize: 15,
//     fontWeight: "700",
//   },
//   signupSecondaryBtn: {
//     width: "100%",
//     paddingVertical: 12,
//     borderRadius: 14,
//     borderWidth: 1,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   signupSecondaryBtnText: {
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });

// const sheetStyles = StyleSheet.create({
//   overlay: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.5)",
//     justifyContent: "flex-end",
//   },
//   sheetContainer: {
//     width: "100%",
//     maxHeight: height * 0.85,
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     paddingTop: 24,
//     paddingBottom: 40,
//   },
//   header: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     paddingHorizontal: 24,
//     marginBottom: 20,
//   },
//   title: {
//     fontSize: 22,
//     fontWeight: "800",
//   },
//   closeButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   content: {
//     paddingHorizontal: 20,
//   },
//   categoryGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     paddingTop: 10,
//   },
//   categoryItem: {
//     width: "25%",
//     alignItems: "center",
//     marginBottom: 24,
//     paddingHorizontal: 4,
//   },
//   categoryIconContainer: {
//     width: "100%",
//     aspectRatio: 1,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 8,
//   },
//   categoryLabel: {
//     fontSize: 12,
//     fontWeight: "600",
//     textAlign: "center",
//     lineHeight: 16,
//   },
//   categoryImage: {
//     width: "70%",
//     height: "70%",
//   },
// });

// const goUpStyles = StyleSheet.create({
//   goUpBtn: {
//     position: "absolute",
//     bottom: 30,
//     alignSelf: "center",
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     justifyContent: "center",
//     alignItems: "center",
//     borderWidth: 1,
//     elevation: 6,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.25,
//     shadowRadius: 6,
//   },
// });

// const promoBannerStyles = StyleSheet.create({
//   container: {
//     marginHorizontal: 16,
//     marginTop: 10,
//     marginBottom: 10,
//     backgroundColor: "#0F172A",
//     borderRadius: 12,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     flexDirection: "row",
//     overflow: "hidden",
//     alignItems: "center",
//   },
//   leftContent: {
//     flex: 0.65,
//     justifyContent: "center",
//   },
//   discountText: {
//     color: "#FFC928",
//     fontSize: 22,
//     fontWeight: "900",
//     marginBottom: 0,
//     letterSpacing: -0.5,
//   },
//   subTitleText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "700",
//     marginBottom: 2,
//   },
//   descriptionText: {
//     color: "#94A3B8",
//     fontSize: 10,
//     fontWeight: "500",
//     lineHeight: 14,
//     marginBottom: 6,
//   },
//   claimBtn: {
//     backgroundColor: "#FFC928",
//     paddingVertical: 5,
//     paddingHorizontal: 12,
//     borderRadius: 16,
//     alignSelf: "flex-start",
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   claimBtnText: {
//     color: "#0F172A",
//     fontWeight: "700",
//     fontSize: 10,
//   },
//   bannerImage: {
//     width: "40%",
//     height: "120%",
//     position: "absolute",
//     right: -10,
//     bottom: -10,
//   },
//   tagContainer: {
//     position: "absolute",
//     top: 0,
//     right: 12,
//     backgroundColor: "#FFC928",
//     paddingVertical: 4,
//     paddingHorizontal: 6,
//     borderBottomLeftRadius: 4,
//     borderBottomRightRadius: 4,
//     alignItems: "center",
//     zIndex: 10,
//   },
//   tagText: {
//     color: "#0F172A",
//     fontSize: 7,
//     fontWeight: "800",
//     textAlign: "center",
//     lineHeight: 9,
//   }
// });

// import { Ionicons } from "@expo/vector-icons";
// import { useFocusEffect, useIsFocused } from "@react-navigation/native";
// import { Image } from "expo-image";
// import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import {
//   ActivityIndicator,
//   Clipboard,
//   Dimensions,
//   FlatList,
//   ImageSourcePropType,
//   InteractionManager,
//   Modal,
//   Pressable,
//   RefreshControl,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View
// } from "react-native";
// import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

// import AnimatedGradientBorder from "../components/AnimatedGradientBorder";

// import Header from "../components/Header";
// import HomeHero from "../components/HomeHero";
// import PromotionalBannerSlider, { PromotionalBanner } from "../components/PromotionalBannerSlider";
// import ServiceCard from "../components/ServiceCard";
// import WhyChooseUs from "../components/WhyChooseUs";
// import { useLanguage } from "../context/LanguageContext";
// import { useTheme } from "../context/ThemeContext"; // @ts-ignore
// import { useBottomNavPadding } from "../hooks/useBottomNavPadding";
// import { useNotification } from "../hooks/useNotification";
// import { supabase, SUPABASE_URL } from "../lib/supabase";
// import LocationService from '../services/LocationService';
// import { COLORS } from "../theme/colors";
// import { MainCategory, Service } from "../types/service";
// import { clearClaimedOffer, getClaimedOffer, setClaimedOffer } from "../utils/priceUtils";

// const { width, height } = Dimensions.get("window");
// const SLIDER_HEIGHT = height * 0.25; // Increased height to reduce empty space

// // ✅ Fuzzy Search Helper (Levenshtein Distance)
// const getLevenshteinDistance = (a: string, b: string) => {
//   const matrix: number[][] = [];

//   for (let i = 0; i <= b.length; i++) {
//     matrix[i] = [i];
//   }
//   for (let j = 0; j <= a.length; j++) {
//     matrix[0][j] = j;
//   }

//   for (let i = 1; i <= b.length; i++) {
//     for (let j = 1; j <= a.length; j++) {
//       if (b.charAt(i - 1) === a.charAt(j - 1)) {
//         matrix[i][j] = matrix[i - 1][j - 1];
//       } else {
//         matrix[i][j] = Math.min(
//           matrix[i - 1][j - 1] + 1,
//           matrix[i][j - 1] + 1,
//           matrix[i - 1][j] + 1
//         );
//       }
//     }
//   }

//   return matrix[b.length][a.length];
// };

// // ✅ Module-level flag: only show popup once per app session
// let hasShownPopupThisSession = false;

// export default function HomeScreen({ navigation }: any) {
//   const { t } = useLanguage();
//   const { theme } = useTheme();
//   const [services, setServices] = useState<Service[]>([]);
//   const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
//   const [activeMainCategory, setActiveMainCategory] = useState<string | null>(null);
//   const [activeCategory, setActiveCategory] = useState("ALL");
//   const [measuredHeights, setMeasuredHeights] = useState<{ [key: string]: number }>({});
//   const [searchText, setSearchText] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const insets = useSafeAreaInsets();
//   const bottomNavPadding = useBottomNavPadding();

//   // ✅ Hero banners state
//   const [heroBanners, setHeroBanners] = useState<ImageSourcePropType[]>([]);
//   const [promotionalBanners, setPromotionalBanners] = useState<PromotionalBanner[]>([]);

//   // ✅ Refs
//   const sliderRef = useRef<FlatList>(null);
//   const pagerRef = useRef<FlatList>(null);
//   const scrollRef = useRef<ScrollView>(null); // Main ScrollView ref
//   const isProgrammaticScroll = useRef(false);
//   const [showGoUp, setShowGoUp] = useState(false);
//   const popupSliderRef = useRef<FlatList>(null);

//   const [currentSlide, setCurrentSlide] = useState(0);
//   const [isUserSwiping, setIsUserSwiping] = useState(false);
//   const [servicesY, setServicesY] = useState(0); // Store Y position of services section

//   // ✅ Popup state
//   const POPUP_WIDTH = Math.min(width - 48, 360);
//   const [popupType, setPopupType] = useState<"APP_POPUP" | "OFFERS" | null>(null);
//   const [appPopups, setAppPopups] = useState<{ title: string; description: string | null; image_url: string | null }[]>([]);
//   const [popupIndex, setPopupIndex] = useState(0);
//   const [activeOffers, setActiveOffers] = useState<{ service_type: string; title: string; offer_percentage: number; description: string | null }[]>([]);
//   const [showPopup, setShowPopup] = useState(false);
//   const { showToast } = useNotification();

//   // ✅ Welcome Reward Popup state
//   const [showWelcomePopup, setShowWelcomePopup] = useState(false);
//   const [welcomeCoupon, setWelcomeCoupon] = useState("");

//   // ✅ Signup 40% OFF Offer Popup state
//   const [showSignupOfferPopup, setShowSignupOfferPopup] = useState(false);
//   const [signupOfferInfo, setSignupOfferInfo] = useState<{ title: string; id?: string } | null>(null);

//   // ✅ Promo Banner state
//   const [activePromoBanner, setActivePromoBanner] = useState<PromotionalBanner | null>(null);
//   const [loadingPromoServices, setLoadingPromoServices] = useState(false);
//   const [showServiceSelectModal, setShowServiceSelectModal] = useState(false);
//   const [selectedPromoServiceId, setSelectedPromoServiceId] = useState<string | null>(null);
//   const [promoBannerServices, setPromoBannerServices] = useState<any[]>([]);

//   const checkWelcomeReward = useCallback(async () => {
//     try {
//       // Safely get the session without forcing a stressful backend refresh
//       const { data: { session }, error: refreshError } = await supabase.auth.getSession();
//       if (refreshError) throw refreshError;

//       const user = session?.user;
//       console.log("🔍 Checking Welcome Reward metadata...");

//       if (user?.user_metadata?.show_welcome_reward && user?.user_metadata?.welcome_coupon_code) {
//         console.log("🎁 Welcome Reward detected!", user.user_metadata.welcome_coupon_code);
//         setWelcomeCoupon(user.user_metadata.welcome_coupon_code);

//         // Short delay to ensure other UI is ready
//         setTimeout(() => {
//           setShowWelcomePopup(true);
//         }, 1000);

//         // Update metadata to NOT show it again
//         await supabase.auth.updateUser({
//           data: { show_welcome_reward: false }
//         });
//       }
//     } catch (err) {
//       console.error("Error checking welcome reward:", err);
//     }
//   }, []);

//   const checkSignupOfferReward = useCallback(async () => {
//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       const user = session?.user;

//       const serviceTitle = user?.user_metadata?.signup_service_title;
//       const serviceId = user?.user_metadata?.signup_service_id;
//       const shouldShow = user?.user_metadata?.show_signup_offer_popup;

//       if (shouldShow && serviceTitle) {
//         setSignupOfferInfo({ title: serviceTitle, id: serviceId });

//         setTimeout(() => {
//           setShowSignupOfferPopup(true);
//         }, 800);

//         // Update metadata to NOT show it again on future visits
//         await supabase.auth.updateUser({
//           data: { show_signup_offer_popup: false }
//         });
//       }
//     } catch (err) {
//       console.error("Error checking signup offer reward:", err);
//     }
//   }, []);

//   const handleGoToSignupService = useCallback(async () => {
//     setShowSignupOfferPopup(false);
//     if (!signupOfferInfo) return;

//     // Search in loaded services list
//     let matchingSvc = services.find(
//       (s) =>
//         (signupOfferInfo.id && s.id === signupOfferInfo.id) ||
//         (signupOfferInfo.title && s.title?.toLowerCase().trim() === signupOfferInfo.title?.toLowerCase().trim())
//     );

//     // If not found in memory, query database directly
//     if (!matchingSvc) {
//       try {
//         let query = supabase.from("services").select("*");
//         if (signupOfferInfo.id) {
//           query = query.eq("id", signupOfferInfo.id);
//         } else if (signupOfferInfo.title) {
//           query = query.eq("title", signupOfferInfo.title);
//         }
//         const { data } = await query.maybeSingle();
//         if (data) matchingSvc = data;
//       } catch (e) {
//         console.log("Error querying service for signup offer:", e);
//       }
//     }

//     if (matchingSvc) {
//       navigation.navigate("ServiceDetail", { service: matchingSvc });
//     } else {
//       showToast("40% OFF discount saved! Browse services to select your booking.", "info");
//     }
//   }, [signupOfferInfo, services, navigation, showToast]);

//   // ✅ Category Sheet state
//   const [categorySheetVisible, setCategorySheetVisible] = useState(false);
//   const [selectedMainCategoryForSheet, setSelectedMainCategoryForSheet] = useState<MainCategory | null>(null);
//   const isFocused = useIsFocused();

//   const fetchServices = useCallback(async () => {
//     const { data, error } = await supabase.from("services").select("*");

//     if (error) {
//       console.log("Supabase error:", error);
//       return;
//     }

//     let serviceList = data || [];

//     // ✅ Fetch active offers
//     const { data: offersData } = await supabase
//       .from("offers")
//       .select("title, offer_percentage")
//       .eq("is_offer_enabled", true);

//     if (offersData && offersData.length > 0) {
//       serviceList = serviceList.map((svc: any) => {
//         const matchingOffer = offersData.find(
//           (o) => o.title.toLowerCase() === svc.title.toLowerCase()
//         );
//         if (matchingOffer && matchingOffer.offer_percentage > 0) {
//           return {
//             ...svc,
//             discount_label: `${matchingOffer.offer_percentage}% OFF`,
//             discount_percent: matchingOffer.offer_percentage,
//           };
//         }
//         return svc;
//       });
//     }

//     setServices(serviceList);
//   }, []);

//   const fetchMainCategories = useCallback(async () => {
//     const { data, error } = await supabase
//       .from("main_categories")
//       .select("*")
//       .order("sort_order", { ascending: true });

//     if (error) {
//       console.log("Main Categories error:", error);
//       return;
//     }
//     setMainCategories(data || []);
//     // Optional: Set the first one as active by default if you want
//     // if (data && data.length > 0) setActiveMainCategory(data[0].id);
//   }, []);

//   const handleBannerPress = useCallback(async (banner: PromotionalBanner) => {
//     console.log("[PROMO] Banner tapped");
//     console.log("[PROMO] Service scope:", banner.service_scope);

//     if (!banner.offer_percentage || banner.offer_percentage <= 0) {
//       return;
//     }

//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       if (session?.user) {
//         // Check for specific banner reuse
//         // Check for specific banner reuse:
// // Blocked if any PAID booking exists with this banner that is NOT cancelled/failed.
// const { data: existingRows, error: existingErr } = await supabase
//   .from("bookings")
//   .select("id, work_status, payment_status, payment_verified")
//   .eq("user_id", session.user.id)
//   .eq("promotional_banner_id", banner.id);

// if (existingErr) {
//   console.error("[PROMO] reuse check error:", existingErr);
// }

// const isAlreadyUsed = (existingRows || []).some((row: any) => {
//   const ps = String(row.payment_status || "").trim().toLowerCase();
//   const ws = String(row.work_status || "").trim().toUpperCase();
//   const paid = row.payment_verified === true && ps === "paid";
//   const isCancelled = ws === "CANCELLED";
//   const isFailed = ws === "PAYMENT FAILED";
//   return paid && !isCancelled && !isFailed;
// });

// if (isAlreadyUsed) {
//   showToast("This offer has already been used.", "info");
//   return;
// }

//         // Check for NEW_USER eligibility if banner is for new users
//         // if (banner.customer_type === "new") {
//         //   const { count: totalPaidCount } = await supabase
//         //     .from("bookings")
//         //     .select("id", { count: "exact", head: true })
//         //     .eq("user_id", session.user.id)
//         //     .eq("payment_verified", true)
//         //     .ilike("payment_status", "paid");

//         //   if (totalPaidCount && totalPaidCount > 0) {
//         //     showToast("This offer is for new users only.", "info");
//         //     // If they have a stale NEW_USER claim locally, clear it since they are no longer eligible
//         //     const existing = await getClaimedOffer();
//         //     if (existing && existing.type === "NEW_USER") {
//         //       await clearClaimedOffer();
//         //     }
//         //     return;
//         //   }
//         // }

//         // Check NEW_USER campaign eligibility
// if (banner.customer_type === "new") {
//   const userCreatedAt = new Date(session.user.created_at);

//   const offerStart = banner.start_date
//     ? new Date(banner.start_date)
//     : null;

//   const offerEnd = banner.end_date
//     ? new Date(banner.end_date)
//     : null;

//   const signupWithinCampaign =
//     offerStart &&
//     offerEnd &&
//     !Number.isNaN(userCreatedAt.getTime()) &&
//     !Number.isNaN(offerStart.getTime()) &&
//     !Number.isNaN(offerEnd.getTime()) &&
//     userCreatedAt >= offerStart &&
//     userCreatedAt <= offerEnd;

//   console.log(
//     `[PROMO] NEW USER campaign check | ` +
//     `signup:${userCreatedAt.toISOString()} | ` +
//     `start:${offerStart?.toISOString()} | ` +
//     `end:${offerEnd?.toISOString()} | ` +
//     `eligible:${signupWithinCampaign}`
//   );

//   // User did not register during this campaign
//   if (!signupWithinCampaign) {
//     showToast(
//       "This offer is only available to users who joined during the offer period.",
//       "info"
//     );

//     const existing = await getClaimedOffer();

//     if (existing && existing.type === "NEW_USER") {
//       await clearClaimedOffer();
//     }

//     return;
//   }

//   // User must also have NO previous paid booking
//   const { count: totalPaidCount } = await supabase
//     .from("bookings")
//     .select("id", { count: "exact", head: true })
//     .eq("user_id", session.user.id)
//     .eq("payment_verified", true)
//     .ilike("payment_status", "paid");

//   if (totalPaidCount && totalPaidCount > 0) {
//     showToast("This offer is for new users only.", "info");

//     const existing = await getClaimedOffer();

//     if (existing && existing.type === "NEW_USER") {
//       await clearClaimedOffer();
//     }

//     return;
//   }
// }
//       }

//       const existingClaim = await getClaimedOffer();
//       console.log("[PROMO] Existing claimed offer:", existingClaim);

//       if (existingClaim) {
//         console.log("[COUPON STEP 8] Existing claim:", existingClaim);

//         if (existingClaim.bannerId === banner.id) {
//           // It's the same banner. Do not return early.
//           // Allow the flow to continue so the service selection modal opens.
//           console.log("[PROMO] Same banner already claimed locally, proceeding to service selection.");
//         } else if (existingClaim.type === "GENERIC_OFFER") {
//           // Preserve generic offers
//           showToast("An offer is already claimed.", "info");
//           return;
//         } else {
//           // Different banner or stale claim -> clear it to allow the new one
//           console.log("[COUPON STEP 8] Clearing different/stale claim to allow new banner.");
//           await clearClaimedOffer();
//         }
//       }

//       if (banner.service_scope === "selected") {
//         setActivePromoBanner(banner);
//         setLoadingPromoServices(true);
//         setShowServiceSelectModal(true);
//         setSelectedPromoServiceId(null);

//         console.log("[PROMO] Fetching services for banner:", banner.id);
//         const { data: svcRels } = await supabase
//           .from("promotional_banner_services")
//           .select("service_id")
//           .eq("banner_id", banner.id);

//         if (svcRels && svcRels.length > 0) {
//           const serviceIds = svcRels.map(r => r.service_id);
//           console.log("[PROMO] Promotional service IDs:", serviceIds);
//           const { data: svcData } = await supabase
//             .from("services")
//             .select("id, title")
//             .in("id", serviceIds);

//           if (svcData) {
//             console.log("[PROMO] Services displayed:", svcData);
//             setPromoBannerServices(svcData);
//           }
//         }
//         setLoadingPromoServices(false);
//       } else {
//         const claimType = banner.customer_type === "new" ? "NEW_USER" : "PROMOTIONAL_BANNER";
//         console.log("[COUPON STEP 8] Banner customer_type:", banner.customer_type);
//         console.log("[COUPON STEP 8] Claim type:", claimType);
//         console.log("[COUPON STEP 8] Offer percentage:", banner.offer_percentage);

//         const claimObject: any = {
//           type: claimType,
//           bannerId: banner.id,
//           offerPercentage: banner.offer_percentage,
//           claimedAt: new Date().toISOString(),
//         };
//         console.log("[PROMO] Final claim:", claimObject);
//         await setClaimedOffer(claimObject);
//         console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
//         console.log("[COUPON STEP 3] New user claim created:", claimObject);
//         console.log("[COUPON STEP 3] New claim type:", claimObject.type);
//         showToast(`Offer Claimed! ${banner.offer_percentage}% discount is ready for your booking.`, "success");
//       }
//     } catch (e) {
//       console.error("Error claiming banner offer:", e);
//       showToast("Failed to claim offer. Please try again.", "error");
//     }
//   }, [showToast]);

//   const handleSelectedServiceClaim = async () => {
//     if (!selectedPromoServiceId || !activePromoBanner) return;

//     const selectedSvc = promoBannerServices.find(s => s.id === selectedPromoServiceId);
//     if (!selectedSvc) return;

//     console.log("[PROMO] Selected service:", selectedSvc);

//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       // if (session?.user) {
//       //   const { count } = await supabase
//       //     .from("bookings")
//       //     .select("*", { count: "exact", head: true })
//       //     .eq("user_id", session.user.id)
//       //     .eq("promotional_banner_id", activePromoBanner.id)
//       //     .eq("payment_status", "paid")
//       //     .eq("payment_verified", true);

//       //   if (count && count > 0) {
//       //     showToast("Offer already used.", "info");
//       //     setShowServiceSelectModal(false);
//       //     return;
//       //   }
//       // }

//     if (session?.user) {
//       // Same reuse rule as handleBannerPress
//       const { data: existingRows, error: existingErr } = await supabase
//         .from("bookings")
//         .select("id, work_status, payment_status, payment_verified")
//         .eq("user_id", session.user.id)
//         .eq("promotional_banner_id", activePromoBanner.id);

//       if (existingErr) {
//         console.error("[PROMO] reuse check error:", existingErr);
//       }

//       const isAlreadyUsed = (existingRows || []).some((row: any) => {
//         const ps = String(row.payment_status || "").trim().toLowerCase();
//         const ws = String(row.work_status || "").trim().toUpperCase();
//         const paid = row.payment_verified === true && ps === "paid";
//         const isCancelled = ws === "CANCELLED";
//         const isFailed = ws === "PAYMENT FAILED";
//         return paid && !isCancelled && !isFailed;
//       });

//       if (isAlreadyUsed) {
//         showToast("This offer has already been used.", "info");
//         setShowServiceSelectModal(false);
//         return;
//       }

//       // NEW_USER campaign check (unchanged)
//       if (activePromoBanner.customer_type === "new") {
//         const userCreatedAt = new Date(session.user.created_at);

//         const offerStart = activePromoBanner.start_date
//           ? new Date(activePromoBanner.start_date)
//           : null;

//         const offerEnd = activePromoBanner.end_date
//           ? new Date(activePromoBanner.end_date)
//           : null;

//         const signupWithinCampaign =
//           offerStart &&
//           offerEnd &&
//           !Number.isNaN(userCreatedAt.getTime()) &&
//           !Number.isNaN(offerStart.getTime()) &&
//           !Number.isNaN(offerEnd.getTime()) &&
//           userCreatedAt >= offerStart &&
//           userCreatedAt <= offerEnd;

//         console.log(
//           `[PROMO] Selected service NEW USER check | ` +
//           `signup:${userCreatedAt.toISOString()} | ` +
//           `start:${offerStart?.toISOString()} | ` +
//           `end:${offerEnd?.toISOString()} | ` +
//           `eligible:${signupWithinCampaign}`
//         );

//         if (!signupWithinCampaign) {
//           showToast(
//             "This offer is only available to users who joined during the offer period.",
//             "info"
//           );
//           setShowServiceSelectModal(false);
//           return;
//         }

//         const { count: totalPaidCount } = await supabase
//           .from("bookings")
//           .select("id", { count: "exact", head: true })
//           .eq("user_id", session.user.id)
//           .eq("payment_verified", true)
//           .ilike("payment_status", "paid");

//         if (totalPaidCount && totalPaidCount > 0) {
//           showToast("This offer is for new users only.", "info");
//           setShowServiceSelectModal(false);
//           return;
//         }
//       }
//     }
//       console.log("[PROMO] Claiming selected service offer:", selectedSvc.title);
//       const claimType = activePromoBanner.customer_type === "new" ? "NEW_USER" : "PROMOTIONAL_BANNER";
//       console.log("[COUPON STEP 8] Banner customer_type:", activePromoBanner.customer_type);
//       console.log("[COUPON STEP 8] Claim type:", claimType);
//       console.log("[COUPON STEP 8] Offer percentage:", activePromoBanner.offer_percentage);

//       const claimObject: any = {
//         type: claimType,
//         bannerId: activePromoBanner.id,
//         serviceId: selectedSvc.id,
//         serviceTitle: selectedSvc.title,
//         offerPercentage: activePromoBanner.offer_percentage ?? 0,
//         claimedAt: new Date().toISOString(),
//       };

//       await setClaimedOffer(claimObject);
//       console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
//       console.log("[COUPON STEP 3] New user claim created:", claimObject);
//       console.log("[COUPON STEP 3] New claim type:", claimObject.type);

//       setShowServiceSelectModal(false);
//       console.log("[PROMO] Claim successful");
//       showToast(`Offer Claimed! ${activePromoBanner.offer_percentage}% discount is ready for your booking.`, "success");
//     } catch (e) {
//       console.error("Error claiming selected service offer:", e);
//       showToast("Failed to claim offer. Please try again.", "error");
//     }
//   };

//   const fetchHeroBanners = useCallback(async () => {
//     const { data, error } = await supabase
//       .from("hero_banners")
//       .select("image_path")
//       .eq("is_active", true)
//       .order("priority", { ascending: true });

//     const fallbackBanners: ImageSourcePropType[] = [
//       require("../../assets/images/1.png"),
//       require("../../assets/images/2.png"),
//       require("../../assets/images/3.png"),
//     ];

//     if (error) {
//       setHeroBanners(fallbackBanners);
//       return;
//     }

//     if (data && data.length > 0) {
//       const bannerUrls = data.map(
//         (banner) => ({ uri: `${SUPABASE_URL}/storage/v1/object/public/hero-images/${banner.image_path}` })
//       );
//       setHeroBanners(bannerUrls);
//       return;
//     }
//     setHeroBanners(fallbackBanners);
//   }, []);

//   // ✅ Fetch promotional banners with eligibility checks

// const fetchPromotionalBanners = useCallback(async () => {
//   const { data, error } = await supabase
//     .from("promotional_banners")
//     .select("*")
//     .eq("is_active", true)
//     .order("display_order", { ascending: true });

//   if (error) {
//     console.log("Promotional Banners error:", error);
//     return;
//   }

//   if (data) {
//     try {
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;

//             // ✅ Fetch banner IDs the user has already CONSUMED.
//       // A banner is consumed only when a booking that used it reaches COMPLETED.
//       const consumedBannerIds = new Set<string>();
//       if (userId) {
//         const { data: usedRows, error: usedError } = await supabase
//           .from("bookings")
//           .select("promotional_banner_id, work_status")
//           .eq("user_id", userId)
//           .not("promotional_banner_id", "is", null);

//         console.log("[Banner] raw used rows:", usedRows, "err:", usedError);

//         if (!usedError && usedRows) {
//           usedRows.forEach((row: any) => {
//             const ws = String(row.work_status || "").trim().toUpperCase();
//             if (ws === "COMPLETED" && row.promotional_banner_id) {
//               consumedBannerIds.add(row.promotional_banner_id);
//             }
//           });
//         }
//       }

//       console.log("[Banner] consumedBannerIds:", Array.from(consumedBannerIds));

//       let customerPincode: string | null = null;
//       let customerHubIds: string[] = [];

//       try {
//         const locResult = await LocationService.getSelectedLocation();
//         if (locResult && locResult.postalCode) {
//           customerPincode = locResult.postalCode;
//         }

//         if (customerPincode) {
//           const { data: hubData } = await supabase
//             .from("hub_locations")
//             .select("id")
//             .eq("pincode", customerPincode);

//           if (hubData) {
//             customerHubIds = hubData.map(h => h.id);
//           }
//         }
//       } catch (e) {
//         console.log("Error resolving customer location:", e);
//       }

//       const { data: bannerLocations } = await supabase
//         .from("promotional_banner_locations")
//         .select("banner_id, location_id");

//       const bannerLocMap: Record<string, string[]> = {};
//       if (bannerLocations) {
//         bannerLocations.forEach(bl => {
//           if (!bannerLocMap[bl.banner_id]) {
//             bannerLocMap[bl.banner_id] = [];
//           }
//           bannerLocMap[bl.banner_id].push(bl.location_id);
//         });
//       }

//       const { data: bannerServices } = await supabase
//         .from("promotional_banner_services")
//         .select("banner_id, service_id");

//       const bannerSvcMap: Record<string, string[]> = {};
//       if (bannerServices) {
//         bannerServices.forEach(bs => {
//           if (!bannerSvcMap[bs.banner_id]) {
//             bannerSvcMap[bs.banner_id] = [];
//           }
//           bannerSvcMap[bs.banner_id].push(bs.service_id);
//         });
//       }

//       const currentServiceId: string | null = null;

//       console.log("=== BANNER ELIGIBILITY CHECK ===");
//       console.log("User ID:", userId);
//       console.log("Consumed Banner IDs:", Array.from(consumedBannerIds));
//       console.log("Customer Pincode:", customerPincode);      console.log("Resolved Hub IDs:", customerHubIds);
//       console.log("Current Service ID:", currentServiceId);

//             const eligibleBanners = data.filter(banner => {
//         // 1. Hide if this user has already consumed THIS banner
//         if (consumedBannerIds.has(banner.id)) {
//           console.log(`Banner ${banner.id} hidden — already consumed by user.`);
//           return false;
//         }

//         // 2. Customer type — no longer tied to any global count.
//         // "new" and "everyone" always eligible until consumed.
//         // "existing" always eligible too (you can tighten this later).
//         // let customerEligible = true;
//         // if (banner.customer_type === "new") {
//         //   customerEligible = true;
//         // } else if (banner.customer_type === "existing") {
//         //   customerEligible = true;
//         // } else if (!banner.customer_type || banner.customer_type === "everyone") {
//         //   customerEligible = true;
//         // }

//         // 2. Customer type + signup date eligibility
// let customerEligible = true;

// if (banner.customer_type === "new") {
//   // New-user campaign:
//   // User must have signed up during this banner's campaign period.
//   if (!userId || !session?.user?.created_at) {
//     customerEligible = false;

//     console.log(
//       `[Banner] ${banner.id} hidden — no authenticated user/signup date.`
//     );
//   } else {
//     const userCreatedAt = new Date(session.user.created_at);
//     const offerStart = banner.start_date
//       ? new Date(banner.start_date)
//       : null;
//     const offerEnd = banner.end_date
//       ? new Date(banner.end_date)
//       : null;

//     if (
//       !offerStart ||
//       !offerEnd ||
//       Number.isNaN(userCreatedAt.getTime()) ||
//       Number.isNaN(offerStart.getTime()) ||
//       Number.isNaN(offerEnd.getTime())
//     ) {
//       customerEligible = false;

//       console.log(
//         `[Banner] ${banner.id} hidden — invalid campaign dates or signup date.`
//       );
//     } else {
//       customerEligible =
//         userCreatedAt >= offerStart &&
//         userCreatedAt <= offerEnd;

//       console.log(
//         `[Banner] NEW USER date check | ` +
//         `signup:${userCreatedAt.toISOString()} | ` +
//         `start:${offerStart.toISOString()} | ` +
//         `end:${offerEnd.toISOString()} | ` +
//         `eligible:${customerEligible}`
//       );
//     }
//   }
// } else if (banner.customer_type === "existing") {
//   customerEligible = true;
// } else if (
//   !banner.customer_type ||
//   banner.customer_type === "everyone"
// ) {
//   customerEligible = true;
// }

//         // 3. Location check (unchanged)
//         let locationEligible = false;
//         if (!banner.pincode_scope || banner.pincode_scope === "all") {
//           locationEligible = true;
//         } else if (banner.pincode_scope === "selected") {
//           const allowedLocs = bannerLocMap[banner.id] || [];
//           locationEligible = customerHubIds.some(hubId => allowedLocs.includes(hubId));
//         }

//         const finalEligible = customerEligible && locationEligible;

//         console.log(
//           `Banner ${banner.id} | consumed:${consumedBannerIds.has(banner.id)} | CustType:${banner.customer_type}(${customerEligible}) | LocScope:${banner.pincode_scope}(${locationEligible}) | Final:${finalEligible}`
//         );
//         return finalEligible;
//       });
//       console.log("================================");
//       setPromotionalBanners(eligibleBanners);
//     } catch (err) {
//       console.error("Error evaluating banner eligibility:", err);
//       setPromotionalBanners(data);
//     }
//   }
// }, []);

//   const fetchPopups = useCallback(async () => {
//     if (hasShownPopupThisSession) return;

//     const { data: popupData } = await supabase
//       .from("app_popups")
//       .select("*")
//       .eq("is_active", true);

//     const { data: offersData } = await supabase
//       .from("offers")
//       .select("*")
//       .eq("is_offer_enabled", true);

//     if (popupData && popupData.length > 0) {
//       setAppPopups(popupData);
//     }

//     if (offersData && offersData.length > 0) {
//       setActiveOffers(offersData);
//     }

//     if (popupData && popupData.length > 0) {
//       setPopupType("APP_POPUP");
//       setShowPopup(true);
//       hasShownPopupThisSession = true;
//     } else if (offersData && offersData.length > 0) {
//       setPopupType("OFFERS");
//       setShowPopup(true);
//       hasShownPopupThisSession = true;
//     }
//   }, []);

//   useEffect(() => {
//     const loadAll = async () => {
//       try {
//         await Promise.all([fetchMainCategories(), fetchServices()]);
//         await Promise.all([fetchHeroBanners(), fetchPromotionalBanners(), fetchPopups()]);
//         await checkWelcomeReward();
//         await checkSignupOfferReward();
//       } catch (err) {
//         console.error("Home load error:", err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     // Wait for navigation transition to finish before fetching
//     const interactionPromise = InteractionManager.runAfterInteractions(() => {
//       loadAll();
//     });

//     return () => interactionPromise.cancel();
//   }, [fetchServices, fetchHeroBanners, fetchPromotionalBanners, fetchPopups, fetchMainCategories, checkWelcomeReward, checkSignupOfferReward]);

//   // 👇👇👇 ADD THE FOCUS BLOCK HERE 👇👇👇
//   useFocusEffect(
//     useCallback(() => {
//       console.log("[Banner Focus] Home focused → refreshing banners");
//       fetchPromotionalBanners();

//       const interval = setInterval(() => {
//         console.log("[Banner Poll] 30s polling refresh");
//         fetchPromotionalBanners();
//       }, 30_000);

//       return () => clearInterval(interval);
//     }, [fetchPromotionalBanners])
//   );

//   // ⬇️⬇️⬇️ ADD THE REALTIME USEEFFECT HERE ⬇️⬇️⬇️
//   useEffect(() => {
//     let subscription: any = null;
//     let isCancelled = false;

//     const setupRealtime = async () => {
//       const { data: { session } } = await supabase.auth.getSession();
//       const userId = session?.user?.id;

//       if (!userId || isCancelled) return;

//       console.log("[Banner Realtime] Subscribing for user:", userId);

//       subscription = supabase
//         .channel(`banner-bookings-${userId}`)
//         .on(
//           "postgres_changes",
//           {
//             event: "UPDATE",
//             schema: "public",
//             table: "bookings",
//             filter: `user_id=eq.${userId}`,
//           },
//           (payload: any) => {
//             const newStatus = String(payload.new?.work_status || "").toUpperCase();
//             const oldStatus = String(payload.old?.work_status || "").toUpperCase();
//             const bannerId = payload.new?.promotional_banner_id;

//             console.log(
//               "[Banner Realtime] Booking updated:",
//               payload.new?.id,
//               `${oldStatus} → ${newStatus}`,
//               "bannerId:",
//               bannerId
//             );

//             // if (newStatus === "COMPLETED" && oldStatus !== "COMPLETED" && bannerId) {
//             //   console.log("[Banner Realtime] Banner booking completed → refreshing banners...");
//             //   fetchPromotionalBanners();
//             // }

//             const becameCompleted = newStatus === "COMPLETED" && oldStatus !== "COMPLETED";
// const becameCancelled = newStatus === "CANCELLED" && oldStatus !== "CANCELLED";
// const becameFailed = newStatus === "PAYMENT FAILED" && oldStatus !== "PAYMENT FAILED";

// if (bannerId && (becameCompleted || becameCancelled || becameFailed)) {
//   console.log("[Banner Realtime] Refreshing banners due to status change →", newStatus);
//   fetchPromotionalBanners();
// }
//           }        )
//         .subscribe((status) => {
//           console.log("[Banner Realtime] Subscription status:", status);
//         });
//     };

//     setupRealtime();

//     return () => {
//       isCancelled = true;
//       if (subscription) {
//         console.log("[Banner Realtime] Unsubscribing");
//         supabase.removeChannel(subscription);
//       }
//     };
//   }, [fetchPromotionalBanners]);
//   // ⬆️⬆️⬆️ END OF REALTIME USEEFFECT ⬆️⬆️⬆️
//   const onRefresh = async () => {
//     setRefreshing(true);
//     await Promise.all([fetchMainCategories(), fetchServices(), fetchHeroBanners(), fetchPromotionalBanners(), fetchPopups()]);
//     setRefreshing(false);
//   };

//   const tabs = useMemo(() => {
//     const categoryMap = new Map<string, number>();

//     // Filter services by active main category
//     const filteredServices = activeMainCategory
//       ? services.filter(s => s.main_category_id === activeMainCategory)
//       : services;

//     filteredServices.forEach((s) => {
//       if (s.service_type && !categoryMap.has(s.service_type)) {
//         categoryMap.set(s.service_type, s.category_order ?? 999);
//       }
//     });

//     const sorted = Array.from(categoryMap.entries()).sort((a, b) => a[1] - b[1]);

//     const result = sorted.map(([type]) => ({
//       label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//       value: type,
//     }));

//     if (result.length > 0) {
//       return [{ label: t("home.allServices"), value: "ALL" }, ...result];
//     }
//     return result;
//   }, [services, t, activeMainCategory]);

//   // Sync activeCategory when tabs change
//   useEffect(() => {
//     if (tabs.length > 0) {
//       const exists = tabs.find(t => t.value === activeCategory);
//       if (!exists) setActiveCategory(tabs[0].value);
//     }
//   }, [tabs, activeCategory]);

//   // ✅ Get unique sub-categories for the bottom sheet
//   const subCategories = useMemo(() => {
//     if (!selectedMainCategoryForSheet) return [];

//     // Use a map to track unique types AND their first found icon
//     const typeMap = new Map<string, { label: string, value: string, icon: string | null, order?: number }>();

//     services
//       .filter(s => s.main_category_id === selectedMainCategoryForSheet.id)
//       .forEach(s => {
//         if (s.service_type) {
//           const type = s.service_type;
//           const existing = typeMap.get(type);

//           // If we haven't found this type yet, OR if we found it but it didn't have an icon and this one does
//           if (!existing || (!existing.icon && s.category_icon_url)) {
//             typeMap.set(type, {
//               label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//               value: type,
//               icon: s.category_icon_url || existing?.icon || null,
//               order: s.category_order ?? existing?.order ?? 9999
//             });
//           }
//         }
//       });

//     const result = Array.from(typeMap.values());

//     // Add 4 specific containers for Insta Help if they don't exist
//     if (selectedMainCategoryForSheet.name === "Insta Help") {
//       const instaItems = [
//         "Kitchen Utensil Cleaning",
//         "Clothes Ironing",
//         "Clothes Folding",
//         "Floor Mopping"
//       ];

//       instaItems.forEach(label => {
//         if (!result.some(r => r.label === label)) {
//           result.push({
//             label,
//             value: label.toUpperCase().replace(/\s+/g, "_"),
//             icon: null,
//             order: 9999
//           });
//         }
//       });
//     }

//     result.sort((a, b) => {
//       const orderA = a.order ?? 9999;
//       const orderB = b.order ?? 9999;
//       if (orderA !== orderB) return orderA - orderB;
//       return a.label.localeCompare(b.label);
//     });

//     return result;
//   }, [services, selectedMainCategoryForSheet]);

//   // ✅ New hook to precalculate all subcategories for all main categories to render on HomeScreen
//   const allSubCategoriesByMainCategory = useMemo(() => {
//     const result = new Map<string, { label: string, value: string, icon: string | null, order?: number }[]>();

//     mainCategories.forEach(mainCat => {
//       const typeMap = new Map<string, { label: string, value: string, icon: string | null, order?: number }>();

//       services
//         .filter(s => s.main_category_id === mainCat.id)
//         .forEach(s => {
//           if (s.service_type) {
//             const type = s.service_type;
//             const existing = typeMap.get(type);

//             if (!existing || (!existing.icon && s.category_icon_url)) {
//               typeMap.set(type, {
//                 label: type.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
//                 value: type,
//                 icon: s.category_icon_url || existing?.icon || null,
//                 order: s.category_order ?? existing?.order ?? 9999
//               });
//             }
//           }
//         });

//       const catSubs = Array.from(typeMap.values());

//       if (mainCat.name === "Insta Help" || mainCat.name === "Express Home Cleaning") {
//         const instaItems = [
//           "Kitchen Utensil Cleaning",
//           "Clothes Ironing",
//           "Clothes Folding",
//           "Floor Mopping"
//         ];

//         instaItems.forEach(label => {
//           if (!catSubs.some(r => r.label === label)) {
//             catSubs.push({
//               label,
//               value: label.toUpperCase().replace(/\s+/g, "_"),
//               icon: null,
//               order: 9999
//             });
//           }
//         });
//       }

//       catSubs.sort((a, b) => {
//         const orderA = a.order ?? 9999;
//         const orderB = b.order ?? 9999;
//         if (orderA !== orderB) return orderA - orderB;
//         return a.label.localeCompare(b.label);
//       });

//       result.set(mainCat.id, catSubs);
//     });

//     return result;
//   }, [mainCategories, services]);

//   const getServicesForCategory = useCallback(
//     (categoryValue: string) => {
//       const search = (searchText ?? "").trim().toLowerCase();
//       return services.filter((service) => {
//         // Must match active Main Category if one is selected
//         if (activeMainCategory && service.main_category_id !== activeMainCategory) return false;

//         const matchesCategory = categoryValue === "ALL" || service.service_type === categoryValue;
//         if (!matchesCategory) return false;
//         if (search.length === 0) return true;

//         const title = (service.title ?? "").toLowerCase();
//         const type = (service.service_type ?? "").toLowerCase();

//         if (title.includes(search) || type.includes(search)) return true;
//         if (search.length > 3 && getLevenshteinDistance(search, type) <= 2) return true;
//         return false;
//       }).sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
//     },
//     [services, searchText, activeMainCategory]
//   );

//   const handleCategoryChange = useCallback(
//     (value: string) => {
//       setActiveCategory(value);
//       const idx = tabs.findIndex((t) => t.value === value);
//       if (idx >= 0 && pagerRef.current) {
//         isProgrammaticScroll.current = true;
//         pagerRef.current.scrollToIndex({ index: idx, animated: true });
//         setTimeout(() => { isProgrammaticScroll.current = false; }, 400);
//       }
//     },
//     [tabs]
//   );

//   const onPagerScrollEnd = useCallback(
//     (e: any) => {
//       if (isProgrammaticScroll.current) return;
//       const idx = Math.round(e.nativeEvent.contentOffset.x / width);
//       if (tabs[idx]) setActiveCategory(tabs[idx].value);
//     },
//     [tabs]
//   );

//   const renderCategoryPage = useCallback(
//     ({ item: tab }: { item: { label: string; value: string } }) => {
//       const pageServices = getServicesForCategory(tab.value);
//       return (
//         <View style={{ width }}>
//           {pageServices.length === 0 ? (
//             <View style={{ marginTop: 60, alignItems: "center" }}>
//               <Ionicons name="search-outline" size={40} color={theme.textMuted} />
//               <Text style={{ marginTop: 12, color: theme.textMuted, fontSize: 16 }}>{t("home.noResults")}</Text>
//             </View>
//           ) : (
//             <FlatList
//               data={pageServices}
//               keyExtractor={(s) => s.id}
//               scrollEnabled={false}
//               numColumns={2}
//               columnWrapperStyle={{ gap: 12, paddingHorizontal: 12 }}
//               renderItem={({ item }) => (
//                 <ServiceCard service={item} onPress={() => navigation.navigate("ServiceDetail", { service: item })} />
//               )}
//               contentContainerStyle={{ paddingBottom: 16 }}
//               onContentSizeChange={(_, h) => {
//                 if (measuredHeights[tab.value] !== h) {
//                   setMeasuredHeights((prev) => ({ ...prev, [tab.value]: h }));
//                 }
//               }}
//             />
//           )}
//         </View>
//       );
//     },
//     [getServicesForCategory, navigation, t, theme, measuredHeights]
//   );

//   const activeCategoryServices = getServicesForCategory(activeCategory);
//   const CARD_ROW_HEIGHT = 320; // Safe fallback height to prevent any layout cutoffs
//   const serviceRows = Math.max(1, Math.ceil(activeCategoryServices.length / 2));
//   const pagerHeight = activeCategoryServices.length === 0
//     ? 150
//     : (measuredHeights[activeCategory] || (serviceRows * CARD_ROW_HEIGHT));

//   // // Auto-slide effect
//   // useEffect(() => {
//   //   if (heroBanners.length <= 1) return;
//   //   const interval = setInterval(() => {
//   //     if (!isUserSwiping) {
//   //       setCurrentSlide((prev) => {
//   //         const next = (prev + 1) % heroBanners.length;
//   //         sliderRef.current?.scrollToIndex({ index: next, animated: true });
//   //         return next;
//   //       });
//   //     }
//   //   }, 4000);
//   //   return () => clearInterval(interval);
//   // }, [heroBanners.length, isUserSwiping]);

//     // ✅ Auto-advance the APP_POPUP carousel every 3 seconds
//   useEffect(() => {
//     if (!showPopup || popupType !== "APP_POPUP" || appPopups.length <= 1) return;

//     const interval = setInterval(() => {
//       setPopupIndex((prev) => {
//         const next = (prev + 1) % appPopups.length;
//         popupSliderRef.current?.scrollToIndex({ index: next, animated: true });
//         return next;
//       });
//     }, 1500); // 3 seconds per slide

//     return () => clearInterval(interval);
//   }, [showPopup, popupType, appPopups.length]);

//   const navigateToExpressCleaning = useCallback(() => {
//     // Check if it's a specific service
//     const expressService = services.find(s => s.title?.toLowerCase().includes("express"));
//     if (expressService) {
//       navigation.navigate("ServiceDetail", { service: expressService });
//       return;
//     }

//     // Check if it's a main category
//     const expressCategory = mainCategories.find(c => c.name.toLowerCase().includes("express"));
//     if (expressCategory) {
//       const subs = allSubCategoriesByMainCategory.get(expressCategory.id) || [];
//       navigation.navigate("CategoryServices", {
//         mainCategoryName: expressCategory.name,
//         mainCategoryId: expressCategory.id,
//         subCategories: subs
//       });
//       return;
//     }

//     // Fallback
//     scrollRef.current?.scrollTo({ y: servicesY || 0, animated: true });
//   }, [services, mainCategories, allSubCategoriesByMainCategory, navigation, servicesY]);

//   return (
//     <View style={{ flex: 1, backgroundColor: theme.background }}>
//       <SafeAreaView style={{ backgroundColor: "#FFC928", flex: 0 }} edges={["top"]} />
//       <StatusBar barStyle="dark-content" backgroundColor="#FFC928" />

//         <ScrollView
//           ref={scrollRef}
//           onScroll={(e) => setShowGoUp(e.nativeEvent.contentOffset.y > 200)}
//           scrollEventThrottle={16}

//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={onRefresh}
//               tintColor={theme.primary}
//               colors={[theme.primary]}
//               progressBackgroundColor={theme.background}
//             />
//           }
//           contentContainerStyle={[{ backgroundColor: theme.background }, bottomNavPadding]}
//         >
//           {/* 1. Header (Logo + Search) */}
//           <Header />

//           {/* 2. Hero Slider */}
//           <HomeHero onBookNow={navigateToExpressCleaning} />

//           {/* New User Promo Banner (Matching Website Image 1) */}
//           <PromotionalBannerSlider banners={promotionalBanners} theme={theme} onBannerPress={handleBannerPress} />

//           {/* 3. Main Category Grid (Explore all services) */}
//           {mainCategories.length > 0 && (
//             <View style={styles.gridContainer} onLayout={(e) => setServicesY(e.nativeEvent.layout.y)}>
//               <View style={styles.grid}>
//                 {mainCategories.map((mainCat) => (
//                   <Pressable
//                     key={mainCat.id}
//                     style={styles.gridItem}
//                     onPress={() => {
//                       const subs = allSubCategoriesByMainCategory.get(mainCat.id) || [];
//                       navigation.navigate("CategoryServices", {
//                         mainCategoryName: mainCat.name,
//                         mainCategoryId: mainCat.id,
//                         subCategories: subs
//                       });
//                     }}
//                   >
//                     {({ pressed }) => (
//                       <>
//                         <View style={[styles.gridIconContainer, pressed && styles.gridItemActive]}>
//                           {mainCat.icon_url ? (
//                             <Image source={{ uri: mainCat.icon_url }} style={styles.gridIcon} contentFit="contain" />
//                           ) : (
//                             <Ionicons name="apps-outline" size={32} color={theme.primary} />
//                           )}
//                         </View>
//                         <Text style={[styles.gridLabel, { color: theme.text }]} numberOfLines={2}>
//                           {mainCat.name}
//                         </Text>
//                       </>
//                     )}
//                   </Pressable>
//                 ))}
//               </View>
//             </View>
//           )}

//           {/* 6. Why Choose Us Section */}
//           <WhyChooseUs onBookNow={navigateToExpressCleaning} />
//         </ScrollView>

//       {/* Popups (Festive & Offers) */}
//       <Modal visible={showPopup && !!popupType} transparent animationType="fade" onRequestClose={() => setShowPopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => {
//           if (popupType === "APP_POPUP" && activeOffers.length > 0) {
//             setPopupType("OFFERS");
//           } else {
//             setShowPopup(false);
//           }
//         }}>
//           <AnimatedGradientBorder borderRadius={20} borderWidth={2} animationSpeed={3} style={{ width: popupType === "APP_POPUP" ? POPUP_WIDTH : "90%" }}>
//             <Pressable onPress={(e) => e.stopPropagation()} style={[popupStyles.container, { backgroundColor: theme.background }]}>
//               <Pressable style={popupStyles.closeBtn} onPress={() => {
//                 if (popupType === "APP_POPUP" && activeOffers.length > 0) {
//                   setPopupType("OFFERS");
//                 } else {
//                   setShowPopup(false);
//                 }
//               }}>
//                 <Ionicons name="close" size={22} color="#fff" />
//               </Pressable>

//               {popupType === "APP_POPUP" ? (
//                 <View>
//                   <FlatList
//                     ref={popupSliderRef}
//                     data={appPopups}
//                     horizontal
//                     pagingEnabled
//                     showsHorizontalScrollIndicator={false}
//                     onMomentumScrollEnd={(e) => setPopupIndex(Math.round(e.nativeEvent.contentOffset.x / POPUP_WIDTH))}
//                     renderItem={({ item }) => (
//                       <View style={{ width: POPUP_WIDTH }}>
//                         {item.image_url ? <Image source={{ uri: item.image_url }} style={popupStyles.appImage} /> : <View style={[popupStyles.appImage, { backgroundColor: theme.surfaceVariant }]} />}
//                         <View style={popupStyles.appContent}>
//                           <Text style={[popupStyles.appTitle, { color: theme.text }]}>{item.title}</Text>
//                           {item.description && <Text style={[popupStyles.appDesc, { color: theme.textLight }]}>{item.description}</Text>}
//                         </View>
//                       </View>
//                     )}
//                   />
//                   {appPopups.length > 1 && (
//                     <View style={popupStyles.dotsRow}>
//                       {appPopups.map((_, i) => <View key={i} style={[popupStyles.pDot, i === popupIndex && { backgroundColor: theme.primary, width: 18 }]} />)}
//                     </View>
//                   )}
//                 </View>
//               ) : (
//                 <View style={popupStyles.offersView}>
//                   <View style={[popupStyles.offHeader, { backgroundColor: theme.primary }]}>
//                     <Text style={popupStyles.offHeaderText}>🎉 Special Offers</Text>
//                   </View>
//                   {activeOffers.map((off, i) => (
//                     <Pressable
//                       key={i}
//                       style={[popupStyles.offItem, { borderBottomColor: theme.border }]}
//                       onPress={async () => {
//                         setShowPopup(false);
//                         const matchingSvc = services.find((s) => s.title === off.title);
//                         if (matchingSvc) {
//                           await setClaimedOffer({
//                             type: "GENERIC_OFFER",
//                             serviceId: matchingSvc.id,
//                             serviceTitle: matchingSvc.title,
//                             offerPercentage: off.offer_percentage || 40,
//                             offerPrice: (off as any).offer_price || (off as any).fixed_price,
//                             claimedAt: new Date().toISOString(),
//                           });
//                           navigation.navigate("ServiceDetail", { service: matchingSvc });
//                         }
//                       }}
//                     >
//                       <View style={{ flex: 1 }}>
//                         <Text style={popupStyles.offType}>{off.service_type}</Text>
//                         <Text style={[popupStyles.offTitle, { color: theme.text }]}>{off.title}</Text>
//                       </View>
//                       <View style={[popupStyles.offBadge, { backgroundColor: theme.primary + "20", borderColor: theme.primary }]}>
//                         <Text style={{ color: theme.primary, fontWeight: '800' }}>{off.offer_percentage}% OFF</Text>
//                       </View>
//                     </Pressable>
//                   ))}
//                   <Pressable style={[popupStyles.footerBtn, { backgroundColor: theme.primary }]} onPress={() => setShowPopup(false)}><Text style={{ fontWeight: '700' }}>Browse Services</Text></Pressable>
//                 </View>
//               )}
//             </Pressable>
//           </AnimatedGradientBorder>
//         </Pressable>
//       </Modal>

//       {/* Welcome Reward Popup */}
//       <Modal visible={showWelcomePopup} transparent animationType="slide" onRequestClose={() => setShowWelcomePopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowWelcomePopup(false)}>
//           <View style={[popupStyles.welcomeCard, { backgroundColor: theme.background }]}>
//             <View style={popupStyles.rewardIconContainer}>
//               <Ionicons name="gift" size={50} color={COLORS.saffron} />
//             </View>
//             <Text style={[popupStyles.welcomeTitle, { color: theme.text }]}>Welcome Reward! 🎉</Text>
//             <Text style={[popupStyles.welcomeDesc, { color: theme.textLight }]}>
//               Thanks for joining us! Here is your ₹50 reward for using a referral code.
//             </Text>
//             <View style={[popupStyles.couponBox, { backgroundColor: theme.surfaceVariant }]}>
//               <Text style={[popupStyles.couponCodeText, { color: theme.text }]}>{welcomeCoupon}</Text>
//               <TouchableOpacity onPress={() => {
//                 Clipboard.setString(welcomeCoupon);
//                 showToast("Code copied!", "success");
//               }}>
//                 <Ionicons name="copy-outline" size={24} color={theme.primary} />
//               </TouchableOpacity>
//             </View>
//             <TouchableOpacity
//               style={[popupStyles.footerBtn, { backgroundColor: theme.primary, width: '100%', margin: 0, marginTop: 24 }]}
//               onPress={() => setShowWelcomePopup(false)}
//             >
//               <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>Great, Thanks!</Text>
//             </TouchableOpacity>
//           </View>
//         </Pressable>
//       </Modal>

//       {/* 40% OFF Post-Signup Service Claim Popup */}
//       <Modal visible={showSignupOfferPopup} transparent animationType="slide" onRequestClose={() => setShowSignupOfferPopup(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowSignupOfferPopup(false)}>
//           <Pressable onPress={(e) => e.stopPropagation()} style={[popupStyles.signupCard, { backgroundColor: theme.background }]}>

//             {/* Header Row */}
//             <View style={popupStyles.signupHeaderRow}>
//               <View style={[popupStyles.offerBadgeTag, { backgroundColor: COLORS.saffron + "20", borderColor: COLORS.saffron }]}>
//                 <Ionicons name="sparkles" size={16} color={COLORS.saffron} />
//                 <Text style={[popupStyles.offerBadgeText, { color: COLORS.saffron }]}>40% OFF UNLOCKED</Text>
//               </View>
//               <Pressable onPress={() => setShowSignupOfferPopup(false)} style={[popupStyles.iconCloseBtn, { backgroundColor: theme.surfaceVariant || "#F0F0F0" }]}>
//                 <Ionicons name="close" size={20} color={theme.text} />
//               </Pressable>
//             </View>

//             {/* Icon Banner */}
//             <View style={popupStyles.giftIconContainer}>
//               <Ionicons name="sparkles-sharp" size={42} color={COLORS.saffron} />
//             </View>

//             {/* Title */}
//             <Text style={[popupStyles.signupModalTitle, { color: theme.text }]}>
//               Claim Your 40% OFF! 🎉
//             </Text>

//             {/* Selected Service Highlight Box */}
//             <View style={[popupStyles.serviceHighlightCard, { backgroundColor: theme.surfaceVariant || "#F8FAFC", borderColor: theme.primary + "40" }]}>
//               <Text style={[popupStyles.serviceHighlightLabel, { color: theme.textLight }]}>
//                 Selected Service Discount:
//               </Text>
//               <Text style={[popupStyles.serviceHighlightTitle, { color: theme.primary }]}>
//                 {signupOfferInfo?.title || "Selected Service"}
//               </Text>
//               <View style={[popupStyles.discountPill, { backgroundColor: theme.primary }]}>
//                 <Text style={popupStyles.discountPillText}>40% OFF Discount Active</Text>
//               </View>
//             </View>

//             {/* Action Buttons */}
//             <TouchableOpacity
//               style={[popupStyles.signupPrimaryBtn, { backgroundColor: theme.primary, marginTop: 10 }]}
//               onPress={handleGoToSignupService}
//               activeOpacity={0.85}
//             >
//               <Text style={popupStyles.signupPrimaryBtnText}>
//                 Claim Offer
//               </Text>
//               <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
//             </TouchableOpacity>

//             <TouchableOpacity
//               style={[popupStyles.signupSecondaryBtn, { borderColor: theme.border || "#E2E8F0" }]}
//               onPress={() => setShowSignupOfferPopup(false)}
//               activeOpacity={0.7}
//             >
//               <Text style={[popupStyles.signupSecondaryBtnText, { color: theme.textLight }]}>
//                 Browse Services
//               </Text>
//             </TouchableOpacity>
//           </Pressable>
//         </Pressable>
//       </Modal>

//       {/* Promotional Banner Selected Service Modal */}
//       <Modal visible={showServiceSelectModal} transparent animationType="slide" onRequestClose={() => setShowServiceSelectModal(false)}>
//         <Pressable style={popupStyles.overlay} onPress={() => setShowServiceSelectModal(false)}>
//           <Pressable onPress={(e) => e.stopPropagation()} style={[sheetStyles.sheetContainer, { backgroundColor: theme.background, position: 'absolute', bottom: 0, width: '100%', padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24 }]}>
//             <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
//               <Text style={{ fontSize: 20, fontWeight: '800', color: theme.text }}>Special Offer</Text>
//               <Pressable onPress={() => setShowServiceSelectModal(false)} style={[popupStyles.iconCloseBtn, { backgroundColor: theme.surfaceVariant || "#F0F0F0" }]}>
//                 <Ionicons name="close" size={20} color={theme.text} />
//               </Pressable>
//             </View>

//             <Text style={{ fontSize: 14, color: theme.textLight, marginBottom: 20 }}>Select a service to use this offer. Only ONE service can be selected.</Text>

//             {loadingPromoServices ? (
//               <View style={{ paddingVertical: 40, alignItems: 'center' }}>
//                 <ActivityIndicator size="large" color={theme.primary} />
//                 <Text style={{ marginTop: 12, color: theme.textLight }}>Loading services...</Text>
//               </View>
//             ) : promoBannerServices.length === 0 ? (
//               <View style={{ paddingVertical: 40, alignItems: 'center' }}>
//                 <Text style={{ color: theme.textLight }}>No services available for this offer.</Text>
//               </View>
//             ) : (
//               <ScrollView style={{ maxHeight: height * 0.4, marginBottom: 20 }}>
//                 {promoBannerServices.map((svc) => {
//                   const isSelected = selectedPromoServiceId === svc.id;
//                   return (
//                     <TouchableOpacity
//                       key={svc.id}
//                       style={{
//                         flexDirection: 'row',
//                         alignItems: 'center',
//                         paddingVertical: 14,
//                         paddingHorizontal: 16,
//                         borderWidth: 1,
//                         borderColor: isSelected ? theme.primary : (theme.border || "#E2E8F0"),
//                         borderRadius: 12,
//                         marginBottom: 10,
//                         backgroundColor: isSelected ? theme.primary + "10" : "transparent"
//                       }}
//                       onPress={() => setSelectedPromoServiceId(svc.id)}
//                       activeOpacity={0.7}
//                     >
//                       <View style={{
//                         width: 20,
//                         height: 20,
//                         borderRadius: 10,
//                         borderWidth: 2,
//                         borderColor: isSelected ? theme.primary : "#CBD5E1",
//                         marginRight: 12,
//                         justifyContent: 'center',
//                         alignItems: 'center'
//                       }}>
//                         {isSelected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary }} />}
//                       </View>
//                       <Text style={{ fontSize: 15, fontWeight: isSelected ? '700' : '500', color: theme.text }}>{svc.title}</Text>
//                     </TouchableOpacity>
//                   );
//                 })}
//               </ScrollView>
//             )}

//             <View style={{ flexDirection: 'row', gap: 12, marginTop: 'auto' }}>
//               <TouchableOpacity
//                 style={{ flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: theme.border || "#E2E8F0", alignItems: 'center', justifyContent: 'center' }}
//                 onPress={() => setShowServiceSelectModal(false)}
//               >
//                 <Text style={{ fontSize: 15, fontWeight: '600', color: theme.textLight }}>Cancel</Text>
//               </TouchableOpacity>
//               <TouchableOpacity
//                 style={{
//                   flex: 1,
//                   paddingVertical: 14,
//                   borderRadius: 14,
//                   backgroundColor: selectedPromoServiceId ? theme.primary : "#E2E8F0",
//                   alignItems: 'center',
//                   justifyContent: 'center'
//                 }}
//                 onPress={handleSelectedServiceClaim}
//                 disabled={!selectedPromoServiceId || loadingPromoServices}
//               >
//                 <Text style={{ fontSize: 15, fontWeight: '700', color: selectedPromoServiceId ? "#FFFFFF" : "#94A3B8" }}>Claim Offer</Text>
//               </TouchableOpacity>
//             </View>
//           </Pressable>
//         </Pressable>
//       </Modal>

//       {/* Floating Go Up Button */}

//       {showGoUp && (
//         <TouchableOpacity
//           style={[goUpStyles.goUpBtn, { backgroundColor: theme.background, borderColor: theme.border }]}
//           onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
//           activeOpacity={0.85}
//         >
//           <Ionicons name="arrow-up" size={24} color={COLORS.saffron} />
//         </TouchableOpacity>
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   center: { flex: 1, justifyContent: "center", alignItems: "center" },
//   homeSearchContainer: {
//     marginHorizontal: 16,
//     marginTop: 16,
//     marginBottom: 8,
//     borderWidth: 1,
//     borderColor: "#E2E8F0",
//     borderRadius: 24,
//     paddingHorizontal: 16,
//     height: 52,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 10,
//     backgroundColor: "#FFFFFF",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.05,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   homeSearchInput: {
//     flex: 1,
//     fontSize: 14,
//     fontWeight: "500",
//   },
//   dots: { position: "absolute", bottom: 12, alignSelf: "center", flexDirection: "row", gap: 6 },
//   dot: { height: 8, borderRadius: 4 },
//   titleRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
//   titleBar: { width: 4, height: 22, backgroundColor: COLORS.saffron, borderRadius: 2 },
//   titleText: { fontSize: 20, fontWeight: "800" },
//   sectionTitle: { fontSize: 18, fontWeight: "700", marginLeft: 16, marginTop: 24, marginBottom: 16 },
//   gridContainer: { paddingHorizontal: 12 },
//   grid: { flexDirection: "row", flexWrap: "wrap" },
//   gridItem: { width: "33.33%", alignItems: "center", marginBottom: 20, paddingHorizontal: 4 },
//   gridItemActive: { opacity: 0.7 },
//   gridIconContainer: {
//     width: "100%",
//     aspectRatio: 1,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 10,
//     backgroundColor: "#F5F7FA",
//     overflow: "hidden", // Ensures image stays within rounded corners
//   },
//   gridIcon: { width: "85%", height: "85%" },
//   gridLabel: { fontSize: 13, fontWeight: "600", textAlign: "center", lineHeight: 18 },
// });

// const popupStyles = StyleSheet.create({
//   overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
//   container: { borderRadius: 20, overflow: "hidden" },
//   closeBtn: { position: "absolute", top: 12, right: 12, zIndex: 20, backgroundColor: "rgba(0,0,0,0.4)", borderRadius: 20, padding: 4 },
//   appImage: { width: "100%", height: 200 },
//   appContent: { padding: 20, alignItems: "center" },
//   appTitle: { fontSize: 18, fontWeight: "800", textAlign: "center" },
//   appDesc: { fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 18 },
//   dotsRow: { flexDirection: "row", justifyContent: "center", paddingBottom: 16, gap: 6 },
//   pDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#ccc" },
//   offersView: { width: "100%" },
//   offHeader: { padding: 16, alignItems: "center" },
//   offHeaderText: { fontSize: 18, fontWeight: "800", color: "#000" },
//   offItem: { flexDirection: "row", padding: 16, borderBottomWidth: 1, alignItems: "center" },
//   offType: { fontSize: 10, color: "#999", fontWeight: "700" },
//   offTitle: { fontSize: 14, fontWeight: "700", marginTop: 2 },
//   offBadge: { padding: 6, borderRadius: 8, borderWidth: 1 },
//   footerBtn: { margin: 16, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
//   welcomeCard: {
//     width: "85%",
//     padding: 24,
//     borderRadius: 24,
//     alignItems: "center",
//     elevation: 5,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.2,
//     shadowRadius: 10,
//   },
//   rewardIconContainer: {
//     width: 80,
//     height: 80,
//     borderRadius: 40,
//     backgroundColor: "rgba(244, 196, 48, 0.15)",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 20,
//   },
//   welcomeTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 10,
//   },
//   welcomeDesc: {
//     fontSize: 14,
//     textAlign: "center",
//     marginBottom: 24,
//     lineHeight: 20,
//   },
//   couponBox: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     width: "100%",
//     padding: 16,
//     borderRadius: 16,
//     borderStyle: "dashed",
//     borderWidth: 2,
//     borderColor: COLORS.saffron,
//   },
//   couponCodeText: {
//     fontSize: 20,
//     fontWeight: "800",
//     letterSpacing: 1,
//   },
//   signupCard: {
//     width: "88%",
//     padding: 22,
//     borderRadius: 24,
//     alignItems: "center",
//     elevation: 8,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.25,
//     shadowRadius: 12,
//   },
//   signupHeaderRow: {
//     width: "100%",
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   offerBadgeTag: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     borderWidth: 1,
//     gap: 6,
//   },
//   offerBadgeText: {
//     fontSize: 12,
//     fontWeight: "800",
//     letterSpacing: 0.5,
//   },
//   iconCloseBtn: {
//     width: 32,
//     height: 32,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   giftIconContainer: {
//     width: 72,
//     height: 72,
//     borderRadius: 36,
//     backgroundColor: "rgba(244, 196, 48, 0.18)",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   signupModalTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 14,
//   },
//   serviceHighlightCard: {
//     width: "100%",
//     padding: 16,
//     borderRadius: 16,
//     borderWidth: 1,
//     alignItems: "center",
//     marginBottom: 14,
//   },
//   serviceHighlightLabel: {
//     fontSize: 12,
//     fontWeight: "600",
//     marginBottom: 4,
//   },
//   serviceHighlightTitle: {
//     fontSize: 18,
//     fontWeight: "800",
//     textAlign: "center",
//     marginBottom: 8,
//   },
//   discountPill: {
//     paddingHorizontal: 12,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   discountPillText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "800",
//   },
//   signupModalDesc: {
//     fontSize: 13,
//     textAlign: "center",
//     lineHeight: 19,
//     marginBottom: 20,
//   },
//   signupPrimaryBtn: {
//     flexDirection: "row",
//     width: "100%",
//     paddingVertical: 14,
//     borderRadius: 14,
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: 10,
//     elevation: 2,
//   },
//   signupPrimaryBtnText: {
//     color: "#FFFFFF",
//     fontSize: 15,
//     fontWeight: "700",
//   },
//   signupSecondaryBtn: {
//     width: "100%",
//     paddingVertical: 12,
//     borderRadius: 14,
//     borderWidth: 1,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   signupSecondaryBtnText: {
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });

// const sheetStyles = StyleSheet.create({
//   overlay: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.5)",
//     justifyContent: "flex-end",
//   },
//   sheetContainer: {
//     width: "100%",
//     maxHeight: height * 0.85,
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     paddingTop: 24,
//     paddingBottom: 40,
//   },
//   header: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     paddingHorizontal: 24,
//     marginBottom: 20,
//   },
//   title: {
//     fontSize: 22,
//     fontWeight: "800",
//   },
//   closeButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   content: {
//     paddingHorizontal: 20,
//   },
//   categoryGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     paddingTop: 10,
//   },
//   categoryItem: {
//     width: "25%",
//     alignItems: "center",
//     marginBottom: 24,
//     paddingHorizontal: 4,
//   },
//   categoryIconContainer: {
//     width: "100%",
//     aspectRatio: 1,
//     borderRadius: 16,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 8,
//   },
//   categoryLabel: {
//     fontSize: 12,
//     fontWeight: "600",
//     textAlign: "center",
//     lineHeight: 16,
//   },
//   categoryImage: {
//     width: "70%",
//     height: "70%",
//   },
// });

// const goUpStyles = StyleSheet.create({
//   goUpBtn: {
//     position: "absolute",
//     bottom: 30,
//     alignSelf: "center",
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     justifyContent: "center",
//     alignItems: "center",
//     borderWidth: 1,
//     elevation: 6,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.25,
//     shadowRadius: 6,
//   },
// });

// const promoBannerStyles = StyleSheet.create({
//   container: {
//     marginHorizontal: 16,
//     marginTop: 10,
//     marginBottom: 10,
//     backgroundColor: "#0F172A",
//     borderRadius: 12,
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     flexDirection: "row",
//     overflow: "hidden",
//     alignItems: "center",
//   },
//   leftContent: {
//     flex: 0.65,
//     justifyContent: "center",
//   },
//   discountText: {
//     color: "#FFC928",
//     fontSize: 22,
//     fontWeight: "900",
//     marginBottom: 0,
//     letterSpacing: -0.5,
//   },
//   subTitleText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "700",
//     marginBottom: 2,
//   },
//   descriptionText: {
//     color: "#94A3B8",
//     fontSize: 10,
//     fontWeight: "500",
//     lineHeight: 14,
//     marginBottom: 6,
//   },
//   claimBtn: {
//     backgroundColor: "#FFC928",
//     paddingVertical: 5,
//     paddingHorizontal: 12,
//     borderRadius: 16,
//     alignSelf: "flex-start",
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   claimBtnText: {
//     color: "#0F172A",
//     fontWeight: "700",
//     fontSize: 10,
//   },
//   bannerImage: {
//     width: "40%",
//     height: "120%",
//     position: "absolute",
//     right: -10,
//     bottom: -10,
//   },
//   tagContainer: {
//     position: "absolute",
//     top: 0,
//     right: 12,
//     backgroundColor: "#FFC928",
//     paddingVertical: 4,
//     paddingHorizontal: 6,
//     borderBottomLeftRadius: 4,
//     borderBottomRightRadius: 4,
//     alignItems: "center",
//     zIndex: 10,
//   },
//   tagText: {
//     color: "#0F172A",
//     fontSize: 7,
//     fontWeight: "800",
//     textAlign: "center",
//     lineHeight: 9,
//   }
// });

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";
import * as Location from "expo-location";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  checkFlashHelpAvailability,
  checkPincodeServiceable,
  getCustomerAppPopups,
  getCustomerConsumedPromotionalBanners,
  getCustomerHeroBanners,
  getCustomerMainCategories,
  getCustomerMyBookings,
  getCustomerOffers,
  getCustomerProfile,
  getCustomerPromotionalBannerRelations,
  getCustomerPromotionalBanners,
  getCustomerServices,
  getFlashHelpCatalogue,
  updateCustomerProfile,
} from "../lib/customerApi";

import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Alert,
  Clipboard,
  Dimensions,
  FlatList,
  ImageSourcePropType,
  InteractionManager,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

import AnimatedGradientBorder from "../components/AnimatedGradientBorder";

import Header from "../components/Header";
import LoadingOverlay from "../components/LoadingOverlay";
import PromotionalBannerSlider, {
  PromotionalBanner,
} from "../components/PromotionalBannerSlider";
import ServiceCard from "../components/ServiceCard";
import WhyChooseUs from "../components/WhyChooseUs";
import OffersDiscountCarousel from "../components/OffersDiscountCarousel";
import ServiceBannerSlider from "../components/ServiceBannerSlider";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext"; // @ts-ignore
import { useBottomNavPadding } from "../hooks/useBottomNavPadding";
import { useNotification } from "../hooks/useNotification";
import { supabase, SUPABASE_URL } from "../lib/supabase";
import LocationService from "../services/LocationService";
import { COLORS } from "../theme/colors";
import {
  FlashHelpAvailability,
  FlashHelpCatalogue,
  FlashHelpCoordinates,
  FlashHelpLocationStatus,
  MainCategory,
  Service,
} from "../types/service";
import {
  classifyFlashHelpAvailabilityResponse,
  isFlashHelpCategory,
} from "../utils/flashHelpUtils";
import {
  clearClaimedOffer,
  getClaimedOffer,
  setClaimedOffer,
} from "../utils/priceUtils";

const { width, height } = Dimensions.get("window");
const SLIDER_HEIGHT = height * 0.25; // Increased height to reduce empty space

// ✅ Fuzzy Search Helper (Levenshtein Distance)
const getLevenshteinDistance = (a: string, b: string) => {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1,
        );
      }
    }
  }

  return matrix[b.length][a.length];
};

// ✅ Module-level flag: only show popup once per app session
let hasShownPopupThisSession = false;

const FALLBACK_CATEGORY_IMAGE = require("../../assets/images/house_cleaning_illustration.png");

interface CategoryGridCardProps {
  title: string;
  imageUrl?: string | null;
  cardWidth: number;
  cardHeight: number;
  isDark: boolean;
  textColor: string;
  surfaceColor: string;
  borderColor: string;
  onPress: () => void;
}

const CategoryGridCard = React.memo(function CategoryGridCard({
  title,
  imageUrl,
  cardWidth,
  cardHeight,
  isDark,
  textColor,
  surfaceColor,
  borderColor,
  onPress,
}: CategoryGridCardProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  const rawUrl = typeof imageUrl === "string" ? imageUrl.trim() : "";
  const isValidRemoteUrl =
    rawUrl.length > 0 && /^(https?:\/\/|data:image\/|file:\/\/)/i.test(rawUrl);
  const imageSource =
    isValidRemoteUrl && !imageError ? { uri: rawUrl } : FALLBACK_CATEGORY_IMAGE;

  const cardBg = isDark ? surfaceColor : "#FFFFFF";
  const fadeEndColor = isDark ? "rgba(31,41,55,0)" : "rgba(255,255,255,0)";
  const fontSize = cardWidth < 160 ? 14 : 15.5;
  const lineHeight = cardWidth < 160 ? 18 : 19.5;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.categoryCardShadow,
        {
          width: cardWidth,
          height: cardHeight,
          backgroundColor: cardBg,
          borderColor: isDark ? borderColor : "#ECEFF3",
          opacity: pressed ? 0.94 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      <View style={[styles.categoryCardInner, { backgroundColor: cardBg }]}>
        {/* Right-side Backend Category Image */}
        <Image
          source={imageSource}
          style={styles.categoryCardImage}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          onError={() => setImageError(true)}
        />

        {/* Smooth Left-to-Right Fade so text on the left stays crisp */}
        <LinearGradient
          colors={[cardBg, cardBg, fadeEndColor]}
          locations={[0, 0.44, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.categoryCardFade}
          pointerEvents="none"
        />

        {/* Left-side Category Name */}
        <View style={styles.categoryCardTextContainer}>
          <Text
            style={[
              styles.categoryCardTitle,
              {
                color: isDark ? textColor : "#111827",
                fontSize,
                lineHeight,
              },
            ]}
            numberOfLines={3}
            ellipsizeMode="tail"
          >
            {title}
          </Text>
        </View>

        {/* Circular Arrow Button near Bottom-Right Corner */}
        <View style={styles.categoryCardArrowBtn} pointerEvents="none">
          <Ionicons
            name="chevron-forward"
            size={15}
            color="#FFFFFF"
            style={{ marginLeft: 1 }}
          />
        </View>
      </View>
    </Pressable>
  );
});

const MainCategoryGridCard = React.memo(function MainCategoryGridCard({
  title,
  imageUrl,
  badgeLabel,
  cardWidth,
  cardHeight,
  isDark,
  textColor,
  surfaceColor,
  borderColor,
  onPress,
}: CategoryGridCardProps & { badgeLabel?: string | null }) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  const rawUrl = typeof imageUrl === "string" ? imageUrl.trim() : "";
  const isValidRemoteUrl =
    rawUrl.length > 0 && /^(https?:\/\/|data:image\/|file:\/\/)/i.test(rawUrl);
  const imageSource =
    isValidRemoteUrl && !imageError ? { uri: rawUrl } : FALLBACK_CATEGORY_IMAGE;

  const cardBg = isDark ? surfaceColor : "#FFFFFF";
  const fontSize = cardWidth < 115 ? 11.5 : 12.5;
  const lineHeight = cardWidth < 115 ? 15 : 16;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.mainCategoryCard,
        {
          width: cardWidth,
          opacity: pressed ? 0.92 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      <View
        style={[
          styles.mainCategoryImageShadow,
          {
            width: cardWidth,
            height: cardHeight,
            backgroundColor: cardBg,
            borderWidth: isDark ? 1 : 0,
            borderColor: isDark ? borderColor : "transparent",
          },
        ]}
      >
        <View
          style={[styles.mainCategoryImageInner, { backgroundColor: cardBg }]}
        >
          <Image
            source={imageSource}
            style={styles.mainCategoryImage}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            onError={() => setImageError(true)}
          />
          {typeof badgeLabel === "string" && badgeLabel.trim().length > 0 && (
            <View
              style={{
                position: "absolute",
                bottom: 6,
                right: 6,
                backgroundColor: "#F4C430",
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderRadius: 999,
                elevation: 2,
              }}
            >
              <Text
                style={{
                  color: "#111827",
                  fontSize: 9.5,
                  fontWeight: "800",
                }}
                numberOfLines={1}
              >
                {badgeLabel.trim()}
              </Text>
            </View>
          )}
        </View>
      </View>

      <Text
        style={[
          styles.mainCategoryTitle,
          {
            color: isDark ? textColor : "#111827",
            fontSize,
            lineHeight,
          },
        ]}
        numberOfLines={3}
        ellipsizeMode="tail"
      >
        {title}
      </Text>
    </Pressable>
  );
});

export default function HomeScreen({ navigation }: any) {
  const { t } = useLanguage();
  const { theme, isDark } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const { width: categoryCardWidth, height: categoryCardHeight } = useMemo(() => {
    const horizontalPadding = 16;
    const columnGap = 10;
    const numColumns = 3;
    const cardWidth = Math.floor(
      (windowWidth - horizontalPadding * 2 - columnGap * (numColumns - 1)) /
        numColumns,
    );
    const cardHeight = Math.round(
      Math.max(82, Math.min(104, cardWidth * 0.85)),
    );
    return { width: cardWidth, height: cardHeight };
  }, [windowWidth]);
  const [services, setServices] = useState<Service[]>([]);
  const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
  const [activeMainCategory, setActiveMainCategory] = useState<string | null>(
    null,
  );
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [measuredHeights, setMeasuredHeights] = useState<{
    [key: string]: number;
  }>({});
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingInitialBanners, setLoadingInitialBanners] = useState(true);

  const isInitialLoading = loading || loadingInitialBanners;
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  const bottomNavPadding = useBottomNavPadding();

  // ✅ Hero banners state
  const [heroBanners, setHeroBanners] = useState<ImageSourcePropType[]>([]);
  const [promotionalBanners, setPromotionalBanners] = useState<
    PromotionalBanner[]
  >([]);
  const [serviceBanners, setServiceBanners] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    const base =
      process.env.EXPO_PUBLIC_API_BASE_URL ||
      process.env.EXPO_PUBLIC_API_URL ||
      "";
    if (!base) return;
    fetch(`${base.replace(/\/$/, "")}/api/v1/service-banners`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const rows = Array.isArray(json)
          ? json
          : Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json?.items)
              ? json.items
              : [];
        if (active) {
          setServiceBanners(
            rows.map((sb: any) => ({
              ...sb,
              banner_category: "service_banner",
              banner_image_url: sb.image_url,
              image_url: sb.image_url,
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // ✅ Refs
  const sliderRef = useRef<FlatList>(null);
  const pagerRef = useRef<FlatList>(null);
  const scrollRef = useRef<ScrollView>(null); // Main ScrollView ref
  const isProgrammaticScroll = useRef(false);
  const [showGoUp, setShowGoUp] = useState(false);
  const popupSliderRef = useRef<FlatList>(null);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isUserSwiping, setIsUserSwiping] = useState(false);
  const [servicesY, setServicesY] = useState(0); // Store Y position of services section

  // ✅ Popup state
  const POPUP_WIDTH = Math.min(width - 48, 360);
  const [popupType, setPopupType] = useState<"APP_POPUP" | "OFFERS" | null>(
    null,
  );
  const [appPopups, setAppPopups] = useState<
    { title: string; description: string | null; image_url: string | null }[]
  >([]);
  const [popupIndex, setPopupIndex] = useState(0);
  const [activeOffers, setActiveOffers] = useState<
    {
      service_type: string;
      title: string;
      offer_percentage: number;
      description: string | null;
    }[]
  >([]);
  const [showPopup, setShowPopup] = useState(false);
  const { showToast } = useNotification();

  // ✅ Welcome Reward Popup state
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [welcomeCoupon, setWelcomeCoupon] = useState("");

  // ✅ Signup 40% OFF Offer Popup state
  const [showSignupOfferPopup, setShowSignupOfferPopup] = useState(false);
  const [signupOfferInfo, setSignupOfferInfo] = useState<{
    title: string;
    id?: string;
  } | null>(null);

  // ✅ Promo Banner state
  const [activePromoBanner, setActivePromoBanner] =
    useState<PromotionalBanner | null>(null);
  const [loadingPromoServices, setLoadingPromoServices] = useState(false);
  const [showServiceSelectModal, setShowServiceSelectModal] = useState(false);
  const [selectedPromoServiceId, setSelectedPromoServiceId] = useState<
    string | null
  >(null);
  const [promoBannerServices, setPromoBannerServices] = useState<any[]>([]);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  // ✅ Flash Help Catalogue & Location Availability State
  const [flashHelpCatalogue, setFlashHelpCatalogue] =
    useState<FlashHelpCatalogue>({
      categories: [],
      service_types: [],
      services: [],
    });
  const [flashHelpLocationStatus, setFlashHelpLocationStatus] =
    useState<FlashHelpLocationStatus>("checking");
  const [flashHelpAvailability, setFlashHelpAvailability] =
    useState<FlashHelpAvailability | null>(null);
  const [flashHelpCoords, setFlashHelpCoords] =
    useState<FlashHelpCoordinates | null>(null);

  const checkWelcomeReward = useCallback(async () => {
    try {
      // Safely get the session without forcing a stressful backend refresh
      const {
        data: { session },
        error: refreshError,
      } = await supabase.auth.getSession();
      if (refreshError) throw refreshError;

      const user = session?.user;
      console.log("🔍 Checking Welcome Reward metadata...");

      if (
        user?.user_metadata?.show_welcome_reward &&
        user?.user_metadata?.welcome_coupon_code
      ) {
        console.log(
          "🎁 Welcome Reward detected!",
          user.user_metadata.welcome_coupon_code,
        );
        setWelcomeCoupon(user.user_metadata.welcome_coupon_code);

        // Short delay to ensure other UI is ready
        setTimeout(() => {
          setShowWelcomePopup(true);
        }, 1000);

        // Update metadata to NOT show it again
        await supabase.auth.updateUser({
          data: { show_welcome_reward: false },
        });
      }
    } catch (err) {
      console.error("Error checking welcome reward:", err);
    }
  }, []);

  const checkSignupOfferReward = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;

      const serviceTitle = user?.user_metadata?.signup_service_title;
      const serviceId = user?.user_metadata?.signup_service_id;
      const shouldShow = user?.user_metadata?.show_signup_offer_popup;

      if (shouldShow && serviceTitle) {
        setSignupOfferInfo({ title: serviceTitle, id: serviceId });

        setTimeout(() => {
          setShowSignupOfferPopup(true);
        }, 800);

        // Update metadata to NOT show it again on future visits
        await supabase.auth.updateUser({
          data: { show_signup_offer_popup: false },
        });
      }
    } catch (err) {
      console.error("Error checking signup offer reward:", err);
    }
  }, []);

  const handleGoToSignupService = useCallback(async () => {
    setShowSignupOfferPopup(false);

    if (!signupOfferInfo) return;

    const isMatchingService = (s: { id: string; title?: string | null }) =>
      (Boolean(signupOfferInfo.id) && s.id === signupOfferInfo.id) ||
      (Boolean(signupOfferInfo.title) &&
        s.title?.toLowerCase().trim() ===
        signupOfferInfo.title?.toLowerCase().trim());

    // Step 1: Search services already loaded into Home Screen state.
    let matchingSvc = services.find(isMatchingService);

    // Step 2: If not found, fetch services through FastAPI.
    if (!matchingSvc) {
      try {
        console.log("[CUSTOMER FASTAPI] Looking up signup offer service");

        const apiServices = await getCustomerServices();

        matchingSvc = apiServices.find(isMatchingService);

        console.log(
          "[CUSTOMER FASTAPI] Signup offer service found:",
          matchingSvc?.title ?? "Not found",
        );
      } catch (error) {
        console.error(
          "[CUSTOMER FASTAPI] Signup offer service lookup failed:",
          error,
        );
      }
    }

    // Step 3: Preserve existing navigation and fallback behavior.
    if (matchingSvc) {
      navigation.navigate("ServiceDetail", {
        service: matchingSvc,
      });
    } else {
      showToast(
        "40% OFF discount saved! Browse services to select your booking.",
        "info",
      );
    }
  }, [signupOfferInfo, services, navigation, showToast]);

  // ✅ Category Sheet state
  const [categorySheetVisible, setCategorySheetVisible] = useState(false);
  const [selectedMainCategoryForSheet, setSelectedMainCategoryForSheet] =
    useState<MainCategory | null>(null);
  const isFocused = useIsFocused();

  const fetchFlashHelpCatalogueData = useCallback(async () => {
    try {
      const catalogue = await getFlashHelpCatalogue();
      setFlashHelpCatalogue(catalogue);
    } catch (error) {
      console.error("[FLASH HELP] Catalogue request failed:", error);
    }
  }, []);

  const detectAndCheckFlashHelpLocation = useCallback(async () => {
    setFlashHelpLocationStatus("checking");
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
        setFlashHelpAvailability(null);
        setFlashHelpCoords(null);
        setFlashHelpLocationStatus("permission_denied");
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setFlashHelpAvailability(null);
        setFlashHelpCoords(null);
        setFlashHelpLocationStatus("gps_error");
        return;
      }

      let coords: { latitude: number; longitude: number } | null = null;
      try {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      } catch (gpsErr) {
        console.warn("[FLASH HELP] GPS location fetch failed:", gpsErr);
        setFlashHelpAvailability(null);
        setFlashHelpCoords(null);
        setFlashHelpLocationStatus("gps_error");
        return;
      }

      setFlashHelpCoords(coords);

      try {
        const availability = await checkFlashHelpAvailability(
          coords.latitude,
          coords.longitude,
        );
        setFlashHelpAvailability(availability);
        setFlashHelpLocationStatus(
          classifyFlashHelpAvailabilityResponse(availability),
        );
      } catch (apiErr) {
        console.error("[FLASH HELP] Availability check failed:", apiErr);
        setFlashHelpAvailability(null);
        setFlashHelpLocationStatus("api_error");
      }
    } catch (err) {
      console.error("[FLASH HELP] Unexpected location detection error:", err);
      setFlashHelpAvailability(null);
      setFlashHelpLocationStatus("gps_error");
    }
  }, []);

  const fetchServices = useCallback(async () => {
    try {
      console.log("[CUSTOMER FASTAPI] Home services request started");

      // Fetch services through Python FastAPI
      let serviceList = await getCustomerServices();

      console.log(
        "[CUSTOMER FASTAPI] Home services received:",
        serviceList.length,
      );

      // Keep existing Supabase offers logic unchanged
      const offersData = await getCustomerOffers();

      console.log(
        "[CUSTOMER FASTAPI] Home offers received:",
        offersData.length,
      );

      // Apply existing promotional discounts
      if (offersData && offersData.length > 0) {
        serviceList = serviceList.map((svc: any) => {
          const matchingOffer = offersData.find(
            (o) => o.title.toLowerCase() === svc.title.toLowerCase(),
          );

          if (matchingOffer && matchingOffer.offer_percentage > 0) {
            return {
              ...svc,
              discount_label: `${matchingOffer.offer_percentage}% OFF`,
              discount_percent: matchingOffer.offer_percentage,
            };
          }

          return svc;
        });
      }

      // Update existing Home Screen state
      setServices(serviceList);
    } catch (error) {
      console.error("[CUSTOMER FASTAPI] Home services request failed:", error);
    }
  }, []);
  const fetchMainCategories = useCallback(async () => {
    try {
      console.log("[CUSTOMER FASTAPI] Main categories request started");

      const categories = await getCustomerMainCategories();

      console.log(
        "[CUSTOMER FASTAPI] Main categories received:",
        categories.length,
      );

      setMainCategories(categories);
    } catch (error) {
      console.error(
        "[CUSTOMER FASTAPI] Main categories request failed:",
        error,
      );
    }
  }, []);

  const handleBannerPress = useCallback(
    async (banner: PromotionalBanner) => {
      // SERVICE-BASED BANNER: Navigate straight to subcategory
      if ((banner as any)?.banner_category === "service_banner") {
        const st = String((banner as any)?.service_type || "").trim();
        if (!st) return;
        const catId = (banner as any)?.category_id || "";
        const matchedCat = mainCategories.find(
          (c) => String(c.id) === String(catId)
        );
        const prettyLabel = st
          .toLowerCase()
          .replace(/\b\w/g, (ch: string) => ch.toUpperCase());
        navigation.navigate("CategoryServices", {
          mainCategoryName: matchedCat?.name || prettyLabel,
          mainCategoryId: catId || matchedCat?.id || "",
          subCategories: [
            {
              label: prettyLabel,
              value: st,
            },
          ],
        });
        return;
      }

      // THIRD-PARTY BANNER: Open external URL directly.
      if (banner.banner_category?.trim().toLowerCase() === "third_party") {
        const url = banner.redirect_url?.trim();

        if (!url || !/^https?:\/\//i.test(url)) {
          showToast("This banner link is unavailable.", "error");
          return;
        }

        try {
          await Linking.openURL(url);
        } catch (error) {
          console.error("[THIRD PARTY BANNER] Failed to open URL:", error);

          showToast("Unable to open this link. Please try again.", "error");
        }

        return;
      }

      console.log("[PROMO] Banner tapped");
      console.log("[PROMO] Service scope:", banner.service_scope);

      if (!banner.offer_percentage || banner.offer_percentage <= 0) {
        return;
      }

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        // 👇 NEW CHECK: Stop flow and show popup if not logged in
        if (!session?.user) {
          setShowLoginPrompt(true);
          return;
        }

        if (session?.user) {
          // 1. Check if user already selected a service for this banner via customer API
          let userProfile: any = null;
          try {
            const profResp = await getCustomerProfile();
            userProfile = profResp?.data;
          } catch (e) {
            console.log("[Banner] Error fetching customer profile:", e);
          }

          const isSameBanner =
            userProfile?.promotional_banner_selected === banner.id;
          const hasSelectedService = !!userProfile?.service_selected;

          if (isSameBanner && hasSelectedService) {
            // Check if this specific selected booking is COMPLETED
            let promoBookings: any[] = [];
            try {
              const myBookings = await getCustomerMyBookings();
              promoBookings = (myBookings || []).filter(
                (b: any) =>
                  b.promotional_banner_id === banner.id &&
                  String(b.work_status || "")
                    .trim()
                    .toUpperCase() === "COMPLETED",
              );
            } catch (e) {
              console.log("[Banner] Error checking promo bookings:", e);
            }

            let hasCompletedSelectedService = false;
            if (promoBookings && promoBookings.length > 0) {
              for (const booking of promoBookings) {
                let bServices = booking.services;
                if (typeof bServices === "string") {
                  try {
                    bServices = JSON.parse(bServices);
                  } catch {
                    bServices = [];
                  }
                }
                if (Array.isArray(bServices)) {
                  if (
                    bServices.some(
                      (s: any) => s.id === userProfile.service_selected,
                    )
                  ) {
                    hasCompletedSelectedService = true;
                    break;
                  }
                }
              }
            }

            if (hasCompletedSelectedService) {
              showToast("This offer has already been used.", "info");
              return;
            }

            // Active / Not completed case -> Fetch selected service
            let selectedService: any = null;
            try {
              const allSvcs = await getCustomerServices();
              selectedService = (allSvcs || []).find(
                (s: any) => s.id === userProfile.service_selected,
              );
            } catch (e) {
              console.log("[Banner] Error fetching service details:", e);
            }

            if (selectedService) {
              // Restore claimedOffer to ensure discount applies even if local storage was cleared
              const claimObject = {
                type: "PROMOTIONAL_BANNER" as const, // <-- Added "as const" to fix TS error
                bannerId: banner.id,
                serviceId: selectedService.id,
                serviceTitle: selectedService.title,
                offerPercentage: banner.offer_percentage ?? 0,
                claimedAt: new Date().toISOString(),
                userId: session.user.id,
                source: "promotional_banner",
              };
              await setClaimedOffer(claimObject);

              Alert.alert(
                "Offer Already Selected",
                `You have already selected ${selectedService.title} for this offer.`,
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "View Service",
                    onPress: () =>
                      navigation.navigate("ServiceDetail", {
                        serviceId: selectedService.id,
                      }),
                  },
                ],
              );
              return;
            } else {
              // Service missing/deleted, clear invalid selection
              await updateCustomerProfile({
                service_selected: null,
                promotional_banner_selected: null,
              });
            }
          } else {
            // Different banner or no selection
            // Allow the flow to continue to the service selection modal
            // The specific service check will be performed in handleSelectedServiceClaim
          }

          // Check for NEW_USER eligibility if banner is for new users
          // if (banner.customer_type === "new") {
          //   const { count: totalPaidCount } = await supabase
          //     .from("bookings")
          //     .select("id", { count: "exact", head: true })
          //     .eq("user_id", session.user.id)
          //     .eq("payment_verified", true)
          //     .ilike("payment_status", "paid");

          //   if (totalPaidCount && totalPaidCount > 0) {
          //     showToast("This offer is for new users only.", "info");
          //     // If they have a stale NEW_USER claim locally, clear it since they are no longer eligible
          //     const existing = await getClaimedOffer();
          //     if (existing && existing.type === "NEW_USER") {
          //       await clearClaimedOffer();
          //     }
          //     return;
          //   }
          // }

          // Check NEW_USER campaign eligibility
          if (banner.customer_type === "new") {
            const userCreatedAt = new Date(session.user.created_at);

            const offerStart = banner.start_date
              ? new Date(banner.start_date)
              : null;

            const offerEnd = banner.end_date ? new Date(banner.end_date) : null;

            const signupWithinCampaign =
              offerStart &&
              offerEnd &&
              !Number.isNaN(userCreatedAt.getTime()) &&
              !Number.isNaN(offerStart.getTime()) &&
              !Number.isNaN(offerEnd.getTime()) &&
              userCreatedAt >= offerStart &&
              userCreatedAt <= offerEnd;

            console.log(
              `[PROMO] NEW USER campaign check | ` +
              `signup:${userCreatedAt.toISOString()} | ` +
              `start:${offerStart?.toISOString()} | ` +
              `end:${offerEnd?.toISOString()} | ` +
              `eligible:${signupWithinCampaign}`,
            );

            // User did not register during this campaign
            if (!signupWithinCampaign) {
              showToast(
                "This offer is only available to users who joined during the offer period.",
                "info",
              );

              const existing = await getClaimedOffer();

              if (existing && existing.type === "NEW_USER") {
                await clearClaimedOffer();
              }

              return;
            }

            // // User must also have NO previous paid booking
            // const { count: totalPaidCount } = await supabase
            //   .from("bookings")
            //   .select("id", { count: "exact", head: true })
            //   .eq("user_id", session.user.id)
            //   .eq("payment_verified", true)
            //   .ilike("payment_status", "paid");

            // if (totalPaidCount && totalPaidCount > 0) {
            //   showToast("This offer is for new users only.", "info");

            //   const existing = await getClaimedOffer();

            //   if (existing && existing.type === "NEW_USER") {
            //     await clearClaimedOffer();
            //   }

            //   return;
            // }
          }
        }

        const existingClaim = await getClaimedOffer();
        console.log("[PROMO] Existing claimed offer:", existingClaim);

        if (existingClaim) {
          console.log("[COUPON STEP 8] Existing claim:", existingClaim);

          if (existingClaim.bannerId === banner.id) {
            // It's the same banner. Do not return early.
            // Allow the flow to continue so the service selection modal opens.
            console.log(
              "[PROMO] Same banner already claimed locally, proceeding to service selection.",
            );
          } else if (existingClaim.type === "GENERIC_OFFER") {
            // Preserve generic offers
            showToast("An offer is already claimed.", "info");
            return;
          } else {
            // Different banner or stale claim -> clear it to allow the new one
            console.log(
              "[COUPON STEP 8] Clearing different/stale claim to allow new banner.",
            );
            await clearClaimedOffer();
          }
        }

        // ALWAYS require service selection for promotional banners
        setActivePromoBanner(banner);
        setLoadingPromoServices(true);
        setShowServiceSelectModal(true);
        setSelectedPromoServiceId(null);

        console.log("[PROMO] Fetching services for banner:", banner.id);

        let svcData = null;

        const allSvcs = await getCustomerServices();
        if (banner.service_scope === "selected") {
          const rels = await getCustomerPromotionalBannerRelations();
          const svcRels = (rels?.services || []).filter(
            (r: any) => r.banner_id === banner.id,
          );

          if (svcRels && svcRels.length > 0) {
            const serviceIds = svcRels.map((r: any) => r.service_id);
            console.log("[PROMO] Promotional service IDs:", serviceIds);
            svcData = (allSvcs || []).filter((s: any) =>
              serviceIds.includes(s.id),
            );
          }
        } else {
          // Fetch all services if scope is not 'selected'
          svcData = allSvcs;
        }

        if (svcData) {
          console.log("[PROMO] Services displayed:", svcData);
          setPromoBannerServices(svcData);
        } else {
          setPromoBannerServices([]);
        }

        setLoadingPromoServices(false);
      } catch (e) {
        console.error("Error claiming banner offer:", e);
        showToast("Failed to claim offer. Please try again.", "error");
      }
    },
    [showToast],
  );

  const handleSelectedServiceClaim = async () => {
    if (!selectedPromoServiceId || !activePromoBanner) return;

    const selectedSvc = promoBannerServices.find(
      (s) => s.id === selectedPromoServiceId,
    );
    if (!selectedSvc) return;

    console.log("[PROMO] Selected service:", selectedSvc);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      // if (session?.user) {
      //   const { count } = await supabase
      //     .from("bookings")
      //     .select("*", { count: "exact", head: true })
      //     .eq("user_id", session.user.id)
      //     .eq("promotional_banner_id", activePromoBanner.id)
      //     .eq("payment_status", "paid")
      //     .eq("payment_verified", true);

      //   if (count && count > 0) {
      //     showToast("Offer already used.", "info");
      //     setShowServiceSelectModal(false);
      //     return;
      //   }
      // }

      if (session?.user) {
        // Check if this specific selected booking is COMPLETED via customer API
        let promoBookings: any[] = [];
        try {
          const myBookings = await getCustomerMyBookings();
          promoBookings = (myBookings || []).filter(
            (b: any) =>
              b.promotional_banner_id === activePromoBanner.id &&
              String(b.work_status || "")
                .trim()
                .toUpperCase() === "COMPLETED",
          );
        } catch (existingErr) {
          console.error("[PROMO] reuse check error:", existingErr);
        }

        let isAlreadyUsed = false;
        if (promoBookings && promoBookings.length > 0) {
          for (const booking of promoBookings) {
            let bServices = booking.services;
            if (typeof bServices === "string") {
              try {
                bServices = JSON.parse(bServices);
              } catch {
                bServices = [];
              }
            }
            if (Array.isArray(bServices)) {
              if (bServices.some((s: any) => s.id === selectedPromoServiceId)) {
                isAlreadyUsed = true;
                break;
              }
            }
          }
        }

        if (isAlreadyUsed) {
          showToast("This offer has already been used.", "info");
          setShowServiceSelectModal(false);
          return;
        }

        // NEW_USER campaign check (unchanged)
        if (activePromoBanner.customer_type === "new") {
          const userCreatedAt = new Date(session.user.created_at);

          const offerStart = activePromoBanner.start_date
            ? new Date(activePromoBanner.start_date)
            : null;

          const offerEnd = activePromoBanner.end_date
            ? new Date(activePromoBanner.end_date)
            : null;

          const signupWithinCampaign =
            offerStart &&
            offerEnd &&
            !Number.isNaN(userCreatedAt.getTime()) &&
            !Number.isNaN(offerStart.getTime()) &&
            !Number.isNaN(offerEnd.getTime()) &&
            userCreatedAt >= offerStart &&
            userCreatedAt <= offerEnd;

          console.log(
            `[PROMO] Selected service NEW USER check | ` +
            `signup:${userCreatedAt.toISOString()} | ` +
            `start:${offerStart?.toISOString()} | ` +
            `end:${offerEnd?.toISOString()} | ` +
            `eligible:${signupWithinCampaign}`,
          );

          if (!signupWithinCampaign) {
            showToast(
              "This offer is only available to users who joined during the offer period.",
              "info",
            );
            setShowServiceSelectModal(false);
            return;
          }

          // const { count: totalPaidCount } = await supabase
          //   .from("bookings")
          //   .select("id", { count: "exact", head: true })
          //   .eq("user_id", session.user.id)
          //   .eq("payment_verified", true)
          //   .ilike("payment_status", "paid");

          // if (totalPaidCount && totalPaidCount > 0) {
          //   showToast("This offer is for new users only.", "info");
          //   setShowServiceSelectModal(false);
          //   return;
          // }
        }
      }
      console.log(
        "[PROMO] Claiming selected service offer:",
        selectedSvc.title,
      );
      // ALWAYS treat promotional banner claims as PROMOTIONAL_BANNER
      const claimType = "PROMOTIONAL_BANNER";
      console.log(
        "[COUPON STEP 8] Banner customer_type:",
        activePromoBanner.customer_type,
      );
      console.log("[COUPON STEP 8] Claim type:", claimType);
      console.log(
        "[COUPON STEP 8] Offer percentage:",
        activePromoBanner.offer_percentage,
      );

      const claimObject: any = {
        type: claimType,
        bannerId: activePromoBanner.id,
        serviceId: selectedSvc.id,
        serviceTitle: selectedSvc.title,
        offerPercentage: activePromoBanner.offer_percentage ?? 0,
        claimedAt: new Date().toISOString(),
        userId: session?.user?.id || null,
        source: "promotional_banner",
      };

      await setClaimedOffer(claimObject);

      if (session?.user?.id) {
        await updateCustomerProfile({
          promotional_banner_selected: activePromoBanner.id,
          service_selected: selectedSvc.id,
        });
      }

      console.log("[COUPON STEP 8] Applying promotional banner:", claimObject);
      console.log("[COUPON STEP 3] New user claim created:", claimObject);
      console.log("[COUPON STEP 3] New claim type:", claimObject.type);

      setShowServiceSelectModal(false);
      console.log("[PROMO] Claim successful");
      showToast(
        `Offer Claimed! ${activePromoBanner.offer_percentage}% discount is ready for your booking.`,
        "success",
      );
    } catch (e) {
      console.error("Error claiming selected service offer:", e);
      showToast("Failed to claim offer. Please try again.", "error");
    }
  };

  const fetchHeroBanners = useCallback(async () => {
    const fallbackBanners: ImageSourcePropType[] = [
      require("../../assets/images/heroimg.png"),
    ];

    try {
      console.log("[CUSTOMER FASTAPI] Hero banners request started");

      const data = await getCustomerHeroBanners();

      console.log("[CUSTOMER FASTAPI] Hero banners received:", data.length);

      if (data.length > 0) {
        const bannerUrls = data.map((banner: any) => {
          const path = banner.image_path || "";
          const uri = path.startsWith("http")
            ? path
            : `${SUPABASE_URL}/storage/v1/object/public/hero-images/${path}`;
          return { uri };
        });

        setHeroBanners(bannerUrls);
        return;
      }

      setHeroBanners(fallbackBanners);
    } catch (error) {
      console.error("[CUSTOMER FASTAPI] Hero banners request failed:", error);

      setHeroBanners(fallbackBanners);
    }
  }, []);

  // ✅ Fetch promotional banners with eligibility checks

  const fetchPromotionalBanners = useCallback(async () => {
    let data: PromotionalBanner[];

    try {
      console.log("[CUSTOMER FASTAPI] Promotional banners request started");

      const apiBanners = await getCustomerPromotionalBanners();

      console.log(
        "[CUSTOMER FASTAPI] Promotional banners received:",
        apiBanners.length,
      );

      data = apiBanners.map(
        (banner): PromotionalBanner => ({
          id: banner.id,
          image_url: banner.image_url ?? "",
          is_active: banner.is_active,
          display_order: banner.display_order,
          start_date: banner.start_date,
          end_date: banner.end_date,
          offer_percentage: banner.offer_percentage ?? undefined,
          service_scope: banner.service_scope ?? undefined,
          customer_type: banner.customer_type ?? undefined,
          pincode_scope: banner.pincode_scope ?? undefined,

          // Third-party banner support
          banner_category: banner.banner_category ?? "promotional",
          redirect_url: banner.redirect_url ?? null,
        }),
      );
    } catch (error) {
      console.error(
        "[CUSTOMER FASTAPI] Promotional banners request failed:",
        error,
      );
      return;
    }

    if (data) {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        let userId = session?.user?.id;

        // Fetch banner IDs the user has already CONSUMED via backend customer API
        const consumedBannerIds = new Set<string>();
        if (session?.user) {
          try {
            const consumedList = await getCustomerConsumedPromotionalBanners();
            (consumedList || []).forEach((id) => consumedBannerIds.add(id));
          } catch (usedError) {
            console.log("[Banner] error fetching consumed banners:", usedError);
          }
        }

        console.log(
          "[Banner] consumedBannerIds:",
          Array.from(consumedBannerIds),
        );

        let customerPincode: string | null = null;
        let customerHubIds: string[] = [];

        try {
          const locResult = await LocationService.getSelectedLocation();
          if (locResult && locResult.postalCode) {
            customerPincode = locResult.postalCode;
          }

          if (customerPincode) {
            const pinCheck = await checkPincodeServiceable(customerPincode);
            if (pinCheck && pinCheck.locations) {
              customerHubIds = pinCheck.locations.map(
                (h: any) => h.id || h.location_id,
              );
            }
          }
        } catch (e) {
          console.log("Error resolving customer location:", e);
        }

        let bannerLocations: any[] = [];
        let bannerServices: any[] = [];
        try {
          const rels = await getCustomerPromotionalBannerRelations();
          bannerLocations = rels?.locations || [];
          bannerServices = rels?.services || [];
        } catch (relError) {
          console.log("Error fetching promotional banner relations:", relError);
        }

        const bannerLocMap: Record<string, string[]> = {};
        if (bannerLocations) {
          bannerLocations.forEach((bl) => {
            if (!bannerLocMap[bl.banner_id]) {
              bannerLocMap[bl.banner_id] = [];
            }
            bannerLocMap[bl.banner_id].push(bl.location_id);
          });
        }

        const bannerSvcMap: Record<string, string[]> = {};
        if (bannerServices) {
          bannerServices.forEach((bs) => {
            if (!bannerSvcMap[bs.banner_id]) {
              bannerSvcMap[bs.banner_id] = [];
            }
            bannerSvcMap[bs.banner_id].push(bs.service_id);
          });
        }

        const currentServiceId: string | null = null;

        console.log("=== BANNER ELIGIBILITY CHECK ===");
        console.log("User ID:", userId);
        console.log("Consumed Banner IDs:", Array.from(consumedBannerIds));
        console.log("Customer Pincode:", customerPincode);
        console.log("Resolved Hub IDs:", customerHubIds);
        console.log("Current Service ID:", currentServiceId);

        const eligibleBanners = data.filter((banner) => {
          // 1. Hide if this user has already consumed THIS banner

          if (
            banner.banner_category?.trim().toLowerCase() !== "third_party" &&
            consumedBannerIds.has(banner.id)
          ) {
            console.log(
              `Banner ${banner.id} hidden — already consumed by user.`,
            );
            return false;
          }

          // 2. Customer type — no longer tied to any global count.
          // "new" and "everyone" always eligible until consumed.
          // "existing" always eligible too (you can tighten this later).
          // let customerEligible = true;
          // if (banner.customer_type === "new") {
          //   customerEligible = true;
          // } else if (banner.customer_type === "existing") {
          //   customerEligible = true;
          // } else if (!banner.customer_type || banner.customer_type === "everyone") {
          //   customerEligible = true;
          // }

          // 2. Customer type + signup date eligibility
          let customerEligible = true;

          // 👇 NEW LOGIC: Allow logged-out users to see banners for marketing
          if (!userId) {
            customerEligible = true;
          }
          // 👇 EXISTING LOGIC for logged-in users
          else if (banner.customer_type === "new") {
            // New-user campaign:
            // User must have signed up during this banner's campaign period.
            if (!session?.user?.created_at) {
              customerEligible = false;

              console.log(
                `[Banner] ${banner.id} hidden — no authenticated user/signup date.`,
              );
            } else {
              const userCreatedAt = new Date(session.user.created_at);
              const offerStart = banner.start_date
                ? new Date(banner.start_date)
                : null;
              const offerEnd = banner.end_date
                ? new Date(banner.end_date)
                : null;

              if (
                !offerStart ||
                !offerEnd ||
                Number.isNaN(userCreatedAt.getTime()) ||
                Number.isNaN(offerStart.getTime()) ||
                Number.isNaN(offerEnd.getTime())
              ) {
                customerEligible = false;

                console.log(
                  `[Banner] ${banner.id} hidden — invalid campaign dates or signup date.`,
                );
              } else {
                customerEligible =
                  userCreatedAt >= offerStart && userCreatedAt <= offerEnd;

                console.log(
                  `[Banner] NEW USER date check | ` +
                  `signup:${userCreatedAt.toISOString()} | ` +
                  `start:${offerStart.toISOString()} | ` +
                  `end:${offerEnd.toISOString()} | ` +
                  `eligible:${customerEligible}`,
                );
              }
            }
          } else if (banner.customer_type === "existing") {
            customerEligible = true;
          } else if (
            !banner.customer_type ||
            banner.customer_type === "everyone"
          ) {
            customerEligible = true;
          }

          // 3. Location check (unchanged)
          let locationEligible = false;
          if (!banner.pincode_scope || banner.pincode_scope === "all") {
            locationEligible = true;
          } else if (banner.pincode_scope === "selected") {
            const allowedLocs = bannerLocMap[banner.id] || [];
            locationEligible = customerHubIds.some((hubId) =>
              allowedLocs.includes(hubId),
            );
          }

          const finalEligible = customerEligible && locationEligible;

          console.log(
            `Banner ${banner.id} | consumed:${consumedBannerIds.has(banner.id)} | CustType:${banner.customer_type}(${customerEligible}) | LocScope:${banner.pincode_scope}(${locationEligible}) | Final:${finalEligible}`,
          );
          return finalEligible;
        });

        console.log("================================");
        setPromotionalBanners(eligibleBanners);
      } catch (err) {
        console.error("Error evaluating banner eligibility:", err);

        setPromotionalBanners(data);
      }
    }
  }, []);

  const fetchPopups = useCallback(async () => {
    if (hasShownPopupThisSession) return;

    const popupData = await getCustomerAppPopups().catch((error) => {
      console.error("[CUSTOMER FASTAPI] App popups request failed:", error);
      return [];
    });

    console.log("[CUSTOMER FASTAPI] App popups received:", popupData.length);

    const offersData = await getCustomerOffers().catch((error) => {
      console.error("[CUSTOMER FASTAPI] Popup offers request failed:", error);
      return [];
    });

    console.log("[CUSTOMER FASTAPI] Popup offers received:", offersData.length);

    if (popupData && popupData.length > 0) {
      setAppPopups(popupData);
    }

    if (offersData && offersData.length > 0) {
      setActiveOffers(offersData);
    }

    if (popupData && popupData.length > 0) {
      setPopupType("APP_POPUP");
      setShowPopup(true);
      hasShownPopupThisSession = true;
    } else if (offersData && offersData.length > 0) {
      setPopupType("OFFERS");
      setShowPopup(true);
      hasShownPopupThisSession = true;
    }
  }, []);

  useEffect(() => {
    const loadAll = async () => {
      try {
        await Promise.all([
          fetchMainCategories(),
          fetchServices(),
          fetchFlashHelpCatalogueData(),
          detectAndCheckFlashHelpLocation(),
        ]);

        await Promise.all([fetchHeroBanners(), fetchPopups()]);

        await checkWelcomeReward();
        await checkSignupOfferReward();
      } catch (err) {
        console.error("Home load error:", err);
      } finally {
        setLoading(false);
      }
    };

    // Wait for navigation transition to finish before fetching
    const interactionPromise = InteractionManager.runAfterInteractions(() => {
      loadAll();
    });

    return () => interactionPromise.cancel();
  }, [
    fetchServices,
    fetchHeroBanners,
    fetchPopups,
    fetchMainCategories,
    fetchFlashHelpCatalogueData,
    detectAndCheckFlashHelpLocation,
    checkWelcomeReward,
    checkSignupOfferReward,
  ]);

  // 👇👇👇 ADD THE FOCUS BLOCK HERE 👇👇👇
  useFocusEffect(
    useCallback(() => {
      console.log("[Banner Focus] Home focused → refreshing banners");

      fetchPromotionalBanners()
        .catch((error) => {
          console.error("Error loading promotional banners:", error);
        })
        .finally(() => {
          setLoadingInitialBanners(false);
        });

      const interval = setInterval(() => {
        console.log("[Banner Poll] 30s polling refresh");
        fetchPromotionalBanners();
      }, 30_000);

      return () => clearInterval(interval);
    }, [fetchPromotionalBanners]),
  );

  // ⬇️⬇️⬇️ ADD THE REALTIME USEEFFECT HERE ⬇️⬇️⬇️
  useEffect(() => {
    let subscription: any = null;
    let isCancelled = false;

    const setupRealtime = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const userId = session?.user?.id;

      if (!userId || isCancelled) return;

      console.log("[Banner Realtime] Subscribing for user:", userId);

      subscription = supabase
        .channel(`banner-bookings-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "bookings",
            filter: `user_id=eq.${userId}`,
          },
          (payload: any) => {
            const newStatus = String(
              payload.new?.work_status || "",
            ).toUpperCase();
            const oldStatus = String(
              payload.old?.work_status || "",
            ).toUpperCase();
            const bannerId = payload.new?.promotional_banner_id;

            console.log(
              "[Banner Realtime] Booking updated:",
              payload.new?.id,
              `${oldStatus} → ${newStatus}`,
              "bannerId:",
              bannerId,
            );

            // if (newStatus === "COMPLETED" && oldStatus !== "COMPLETED" && bannerId) {
            //   console.log("[Banner Realtime] Banner booking completed → refreshing banners...");
            //   fetchPromotionalBanners();
            // }

            const becameCompleted =
              newStatus === "COMPLETED" && oldStatus !== "COMPLETED";
            const becameCancelled =
              newStatus === "CANCELLED" && oldStatus !== "CANCELLED";
            const becameFailed =
              newStatus === "PAYMENT FAILED" && oldStatus !== "PAYMENT FAILED";

            if (
              bannerId &&
              (becameCompleted || becameCancelled || becameFailed)
            ) {
              console.log(
                "[Banner Realtime] Refreshing banners due to status change →",
                newStatus,
              );
              fetchPromotionalBanners();
            }
          },
        )
        .subscribe((status) => {
          console.log("[Banner Realtime] Subscription status:", status);
        });
    };

    setupRealtime();

    return () => {
      isCancelled = true;
      if (subscription) {
        console.log("[Banner Realtime] Unsubscribing");
        supabase.removeChannel(subscription);
      }
    };
  }, [fetchPromotionalBanners]);
  // ⬆️⬆️⬆️ END OF REALTIME USEEFFECT ⬆️⬆️⬆️
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchMainCategories(),
      fetchServices(),
      fetchFlashHelpCatalogueData(),
      detectAndCheckFlashHelpLocation(),
      fetchHeroBanners(),
      fetchPromotionalBanners(),
      fetchPopups(),
    ]);
    setRefreshing(false);
  };

  const flashHelpCategoryIds = useMemo(() => {
    const ids = new Set<string>();
    flashHelpCatalogue.categories.forEach((cat) => {
      if (cat.id) ids.add(cat.id);
    });
    mainCategories.forEach((cat) => {
      if (isFlashHelpCategory(cat, ids) && cat.id) {
        ids.add(cat.id);
      }
    });
    return ids;
  }, [flashHelpCatalogue.categories, mainCategories]);

  // Always display Flash Help categories on the Home Screen regardless of location
  const displayedMainCategories = useMemo(() => {
    const merged = new Map<string, MainCategory>();
    mainCategories.forEach((cat) => {
      if (cat.id) merged.set(cat.id, cat);
    });
    flashHelpCatalogue.categories.forEach((cat) => {
      if (cat.id && !merged.has(cat.id)) {
        merged.set(cat.id, cat);
      }
    });
    return Array.from(merged.values()).sort(
      (a, b) => (a.sort_order ?? 9999) - (b.sort_order ?? 9999),
    );
  }, [mainCategories, flashHelpCatalogue.categories]);

  const handleOpenCategorySheet = useCallback(
    (mainCat: MainCategory) => {
      if (isFlashHelpCategory(mainCat, flashHelpCategoryIds)) {
        navigation.navigate("FlashHelp", {
          mainCategory: mainCat,
          initialCatalogue: flashHelpCatalogue,
          initialLocationStatus: flashHelpLocationStatus,
          initialAvailability: flashHelpAvailability,
          initialCoords: flashHelpCoords,
        });
        return;
      }

      setSelectedMainCategoryForSheet(mainCat);
      setCategorySheetVisible(true);
    },
    [
      flashHelpCategoryIds,
      navigation,
      flashHelpCatalogue,
      flashHelpLocationStatus,
      flashHelpAvailability,
      flashHelpCoords,
    ],
  );

  const tabs = useMemo(() => {
    const categoryMap = new Map<string, number>();

    // Filter services by active main category
    const filteredServices = activeMainCategory
      ? services.filter((s) => s.main_category_id === activeMainCategory)
      : services;

    filteredServices.forEach((s) => {
      if (s.service_type && !categoryMap.has(s.service_type)) {
        categoryMap.set(s.service_type, s.category_order ?? 999);
      }
    });

    const sorted = Array.from(categoryMap.entries()).sort(
      (a, b) => a[1] - b[1],
    );

    const result = sorted.map(([type]) => ({
      label: type
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      value: type,
    }));

    if (result.length > 0) {
      return [{ label: t("home.allServices"), value: "ALL" }, ...result];
    }
    return result;
  }, [services, t, activeMainCategory]);

  // Sync activeCategory when tabs change
  useEffect(() => {
    if (tabs.length > 0) {
      const exists = tabs.find((t) => t.value === activeCategory);
      if (!exists) setActiveCategory(tabs[0].value);
    }
  }, [tabs, activeCategory]);

  // ✅ Get unique sub-categories for the bottom sheet (regular categories only; Flash Help uses Admin catalogue/hub mappings)
  const subCategories = useMemo(() => {
    if (!selectedMainCategoryForSheet) return [];
    if (isFlashHelpCategory(selectedMainCategoryForSheet, flashHelpCategoryIds)) {
      return [];
    }

    // Use a map to track unique types AND their first found icon
    const typeMap = new Map<
      string,
      { label: string; value: string; icon: string | null; order?: number }
    >();

    services
      .filter((s) => s.main_category_id === selectedMainCategoryForSheet.id)
      .forEach((s) => {
        if (s.service_type) {
          const type = s.service_type;
          const existing = typeMap.get(type);

          // If we haven't found this type yet, OR if we found it but it didn't have an icon and this one does
          if (!existing || (!existing.icon && s.category_icon_url)) {
            typeMap.set(type, {
              label: type
                .toLowerCase()
                .replace(/_/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase()),
              value: type,
              icon: s.category_icon_url || existing?.icon || null,
              order: s.category_order ?? existing?.order ?? 9999,
            });
          }
        }
      });

    const result = Array.from(typeMap.values());

    // Add 4 specific containers for Insta Help if they don't exist
    if (selectedMainCategoryForSheet.name === "Insta Help") {
      const instaItems = [
        "Kitchen Utensil Cleaning",
        "Clothes Ironing",
        "Clothes Folding",
        "Floor Mopping",
      ];

      instaItems.forEach((label) => {
        if (!result.some((r) => r.label === label)) {
          result.push({
            label,
            value: label.toUpperCase().replace(/\s+/g, "_"),
            icon: null,
            order: 9999,
          });
        }
      });
    }

    result.sort((a, b) => {
      const orderA = a.order ?? 9999;
      const orderB = b.order ?? 9999;
      if (orderA !== orderB) return orderA - orderB;
      return a.label.localeCompare(b.label);
    });

    return result;
  }, [services, selectedMainCategoryForSheet, flashHelpCategoryIds]);

  // ✅ New hook to precalculate all subcategories for all main categories to render on HomeScreen
  const allSubCategoriesByMainCategory = useMemo(() => {
    const result = new Map<
      string,
      { label: string; value: string; icon: string | null; order?: number }[]
    >();

    mainCategories.forEach((mainCat) => {
      if (isFlashHelpCategory(mainCat, flashHelpCategoryIds)) {
        return;
      }
      const typeMap = new Map<
        string,
        { label: string; value: string; icon: string | null; order?: number }
      >();

      services
        .filter((s) => s.main_category_id === mainCat.id)
        .forEach((s) => {
          if (s.service_type) {
            const type = s.service_type;
            const existing = typeMap.get(type);

            if (!existing || (!existing.icon && s.category_icon_url)) {
              typeMap.set(type, {
                label: type
                  .toLowerCase()
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase()),
                value: type,
                icon: s.category_icon_url || existing?.icon || null,
                order: s.category_order ?? existing?.order ?? 9999,
              });
            }
          }
        });

      const catSubs = Array.from(typeMap.values());

      if (
        mainCat.name === "Insta Help" ||
        mainCat.name === "Express Home Cleaning"
      ) {
        const instaItems = [
          "Kitchen Utensil Cleaning",
          "Clothes Ironing",
          "Clothes Folding",
          "Floor Mopping",
        ];

        instaItems.forEach((label) => {
          if (!catSubs.some((r) => r.label === label)) {
            catSubs.push({
              label,
              value: label.toUpperCase().replace(/\s+/g, "_"),
              icon: null,
              order: 9999,
            });
          }
        });
      }

      catSubs.sort((a, b) => {
        const orderA = a.order ?? 9999;
        const orderB = b.order ?? 9999;
        if (orderA !== orderB) return orderA - orderB;
        return a.label.localeCompare(b.label);
      });

      result.set(mainCat.id, catSubs);
    });

    return result;
  }, [mainCategories, services, flashHelpCategoryIds]);

  const getServicesForCategory = useCallback(
    (categoryValue: string) => {
      const search = (searchText ?? "").trim().toLowerCase();
      return services
        .filter((service) => {
          // Must match active Main Category if one is selected
          if (
            activeMainCategory &&
            service.main_category_id !== activeMainCategory
          )
            return false;

          const matchesCategory =
            categoryValue === "ALL" || service.service_type === categoryValue;
          if (!matchesCategory) return false;
          if (search.length === 0) return true;

          const title = (service.title ?? "").toLowerCase();
          const type = (service.service_type ?? "").toLowerCase();

          if (title.includes(search) || type.includes(search)) return true;
          if (search.length > 3 && getLevenshteinDistance(search, type) <= 2)
            return true;
          return false;
        })
        .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
    },
    [services, searchText, activeMainCategory],
  );

  const handleCategoryChange = useCallback(
    (value: string) => {
      setActiveCategory(value);
      const idx = tabs.findIndex((t) => t.value === value);
      if (idx >= 0 && pagerRef.current) {
        isProgrammaticScroll.current = true;
        pagerRef.current.scrollToIndex({ index: idx, animated: true });
        setTimeout(() => {
          isProgrammaticScroll.current = false;
        }, 400);
      }
    },
    [tabs],
  );

  const onPagerScrollEnd = useCallback(
    (e: any) => {
      if (isProgrammaticScroll.current) return;
      const idx = Math.round(e.nativeEvent.contentOffset.x / width);
      if (tabs[idx]) setActiveCategory(tabs[idx].value);
    },
    [tabs],
  );

  const renderCategoryPage = useCallback(
    ({ item: tab }: { item: { label: string; value: string } }) => {
      const pageServices = getServicesForCategory(tab.value);
      return (
        <View style={{ width }}>
          {pageServices.length === 0 ? (
            <View style={{ marginTop: 60, alignItems: "center" }}>
              <Ionicons
                name="search-outline"
                size={40}
                color={theme.textMuted}
              />
              <Text
                style={{ marginTop: 12, color: theme.textMuted, fontSize: 16 }}
              >
                {t("home.noResults")}
              </Text>
            </View>
          ) : (
            <FlatList
              data={pageServices}
              keyExtractor={(s) => s.id}
              scrollEnabled={false}
              numColumns={2}
              columnWrapperStyle={{ gap: 12, paddingHorizontal: 12 }}
              renderItem={({ item }) => (
                <ServiceCard
                  service={item}
                  onPress={() =>
                    navigation.navigate("ServiceDetail", { service: item })
                  }
                />
              )}
              contentContainerStyle={{ paddingBottom: 16 }}
              onContentSizeChange={(_, h) => {
                if (measuredHeights[tab.value] !== h) {
                  setMeasuredHeights((prev) => ({ ...prev, [tab.value]: h }));
                }
              }}
            />
          )}
        </View>
      );
    },
    [getServicesForCategory, navigation, t, theme, measuredHeights],
  );

  const activeCategoryServices = getServicesForCategory(activeCategory);
  const CARD_ROW_HEIGHT = 320; // Safe fallback height to prevent any layout cutoffs
  const serviceRows = Math.max(1, Math.ceil(activeCategoryServices.length / 2));
  const pagerHeight =
    activeCategoryServices.length === 0
      ? 150
      : measuredHeights[activeCategory] || serviceRows * CARD_ROW_HEIGHT;

  // // Auto-slide effect
  // useEffect(() => {
  //   if (heroBanners.length <= 1) return;
  //   const interval = setInterval(() => {
  //     if (!isUserSwiping) {
  //       setCurrentSlide((prev) => {
  //         const next = (prev + 1) % heroBanners.length;
  //         sliderRef.current?.scrollToIndex({ index: next, animated: true });
  //         return next;
  //       });
  //     }
  //   }, 4000);
  //   return () => clearInterval(interval);
  // }, [heroBanners.length, isUserSwiping]);

  // ✅ Auto-advance the APP_POPUP carousel every 3 seconds
  useEffect(() => {
    if (!showPopup || popupType !== "APP_POPUP" || appPopups.length <= 1)
      return;

    const interval = setInterval(() => {
      setPopupIndex((prev) => {
        const next = (prev + 1) % appPopups.length;
        popupSliderRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 1500); // 3 seconds per slide

    return () => clearInterval(interval);
  }, [showPopup, popupType, appPopups.length]);

  const navigateToFlashHelp = useCallback(() => {
    const flashHelpCategory = displayedMainCategories.find((cat) =>
      isFlashHelpCategory(cat, flashHelpCategoryIds),
    );
    if (flashHelpCategory) {
      handleOpenCategorySheet(flashHelpCategory);
      return;
    }

    navigation.navigate("FlashHelp", {
      mainCategory: flashHelpCatalogue.categories[0],
      initialCatalogue: flashHelpCatalogue,
      initialLocationStatus: flashHelpLocationStatus,
      initialAvailability: flashHelpAvailability,
      initialCoords: flashHelpCoords,
    });
  }, [
    displayedMainCategories,
    flashHelpCategoryIds,
    handleOpenCategorySheet,
    navigation,
    flashHelpCatalogue,
    flashHelpLocationStatus,
    flashHelpAvailability,
    flashHelpCoords,
  ]);

  const isSearching = searchText.trim().length > 0;
  const searchResults = useMemo(
    () => (isSearching ? getServicesForCategory("ALL") : []),
    [isSearching, getServicesForCategory],
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <SafeAreaView
        style={{ backgroundColor: "#FFC928", flex: 0 }}
        edges={["top"]}
      />
      <StatusBar barStyle="dark-content" backgroundColor="#FFC928" />

      <LoadingOverlay
        visible={isFocused && isInitialLoading && !refreshing}
        message="Loading your services..."
      />

      <ScrollView
        ref={scrollRef}
        onScroll={(e) => setShowGoUp(e.nativeEvent.contentOffset.y > 200)}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
            progressBackgroundColor={theme.background}
          />
        }
        contentContainerStyle={[
          { backgroundColor: theme.background },
          bottomNavPadding,
        ]}
      >
        {/* 1. Compact Header (Greeting, Location, Profile, Search) */}
        <Header
          searchValue={searchText}
          onSearchChange={setSearchText}
          onClearSearch={() => setSearchText("")}
        />

        {isSearching ? (
          <View style={styles.searchResultsSection}>
            <View style={styles.searchResultsHeader}>
              <Text style={[styles.searchResultsTitle, { color: theme.text }]}>
                Search Results ({searchResults.length})
              </Text>
              <TouchableOpacity onPress={() => setSearchText("")}>
                <Text style={styles.clearSearchText}>Clear</Text>
              </TouchableOpacity>
            </View>

            {searchResults.length === 0 ? (
              <View style={styles.emptySearchContainer}>
                <Ionicons
                  name="search-outline"
                  size={40}
                  color={theme.textMuted}
                />
                <Text
                  style={[styles.emptySearchText, { color: theme.textMuted }]}
                >
                  {t("home.noResults")}
                </Text>
              </View>
            ) : (
              <View style={styles.searchResultsGrid}>
                {searchResults.map((item) => (
                  <View key={item.id} style={{ width: categoryCardWidth }}>
                    <ServiceCard
                      service={item}
                      onPress={() =>
                        navigation.navigate("ServiceDetail", { service: item })
                      }
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : (
          <>
            {/* 2. Dynamic Promotional + Third-Party + Service Banner Carousel */}
            <PromotionalBannerSlider
              banners={[...promotionalBanners, ...serviceBanners] as any}
              theme={theme}
              onBannerPress={handleBannerPress}
            />

            {/* 3. Main Category Grid */}
            {displayedMainCategories.length > 0 && (
              <View
                style={styles.gridContainer}
                onLayout={(e) => setServicesY(e.nativeEvent.layout.y)}
              >
                <View style={styles.grid}>
                  {displayedMainCategories.map((mainCat) => (
                    <MainCategoryGridCard
                      key={mainCat.id}
                      title={mainCat.name}
                      imageUrl={mainCat.icon_url}
                      badgeLabel={(mainCat as any).badge_label}
                      cardWidth={categoryCardWidth}
                      cardHeight={categoryCardHeight}
                      isDark={isDark}
                      textColor={theme.text}
                      surfaceColor={theme.surface}
                      borderColor={theme.border}
                      onPress={() => handleOpenCategorySheet(mainCat)}
                    />
                  ))}
                </View>
              </View>
            )}

            {/* Offers And Discount Carousel */}
            <OffersDiscountCarousel textColor={theme.text} />

            {/* 4. Why Choose Neatify Section */}
            <WhyChooseUs onBookNow={navigateToFlashHelp} />
          </>
        )}
      </ScrollView>

      {/* Main Category → Service Type Bottom Sheet */}
      <Modal
        visible={categorySheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCategorySheetVisible(false)}
      >
        <Pressable
          style={sheetStyles.overlay}
          onPress={() => setCategorySheetVisible(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={sheetStyles.categorySheetContainer}
          >
            {/* Drag Handle */}
            <View style={sheetStyles.dragHandle} />

            {/* Header */}
            <View style={sheetStyles.header}>
              {/* Main Category Image */}
              <View style={sheetStyles.headerImageContainer}>
                {selectedMainCategoryForSheet?.icon_url ? (
                  <Image
                    source={{ uri: selectedMainCategoryForSheet.icon_url }}
                    style={sheetStyles.headerImage}
                    contentFit="contain"
                  />
                ) : (
                  <View style={sheetStyles.headerFallbackIcon}>
                    <Ionicons name="grid-outline" size={28} color="#F4C430" />
                  </View>
                )}
              </View>

              {/* Main Category Name and Subtitle */}
              <View style={sheetStyles.headerTextContainer}>
                <Text style={sheetStyles.title} numberOfLines={2}>
                  {selectedMainCategoryForSheet?.name}
                </Text>

                <Text style={sheetStyles.subtitle}>Choose a category</Text>
              </View>

              {/* Close Button */}
              <Pressable
                onPress={() => setCategorySheetVisible(false)}
                style={({ pressed }) => [
                  sheetStyles.closeButton,
                  pressed && sheetStyles.closeButtonPressed,
                ]}
                hitSlop={10}
              >
                <Ionicons name="close" size={18} color="#111827" />
              </Pressable>
            </View>

            <ScrollView
              style={sheetStyles.scrollView}
              contentContainerStyle={sheetStyles.content}
              showsVerticalScrollIndicator={false}
            >
              {subCategories.length === 0 ? (
                <Text style={sheetStyles.emptyText}>
                  No service types available.
                </Text>
              ) : (
                <View style={sheetStyles.categoryList}>
                  {subCategories.map((item) => (
                    <CategoryGridCard
                      key={item.value}
                      title={item.label}
                      imageUrl={item.icon}
                      cardWidth={categoryCardWidth}
                      cardHeight={categoryCardHeight}
                      isDark={isDark}
                      textColor={theme.text}
                      surfaceColor={theme.surface}
                      borderColor={theme.border}
                      onPress={() => {
                        if (!selectedMainCategoryForSheet) return;

                        setCategorySheetVisible(false);

                        navigation.navigate("CategoryServices", {
                          mainCategoryName: selectedMainCategoryForSheet.name,
                          mainCategoryId: selectedMainCategoryForSheet.id,
                          subCategories: [item],
                        });
                      }}
                    />
                  ))}
                </View>
              )}
            </ScrollView>

            {/* Decorative Footer Illustration */}
            <View
              style={[
                sheetStyles.footerContainer,
                { height: 84 + insets.bottom },
              ]}
              pointerEvents="none"
            >
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 360 90"
                preserveAspectRatio="none"
                style={StyleSheet.absoluteFill}
              >
                <Path
                  d="M0,44 C65,24 130,62 210,36 C275,16 325,22 360,30 L360,90 L0,90 Z"
                  fill="#FFF4C7"
                />
                <Path
                  d="M0,56 C55,34 115,44 175,62 C235,80 295,54 360,46 L360,90 L0,90 Z"
                  fill="#FFE066"
                />
              </Svg>

              <View
                style={[
                  sheetStyles.footerContent,
                  { paddingBottom: insets.bottom },
                ]}
              >
                <Svg
                  width={136}
                  height={46}
                  viewBox="0 0 136 46"
                  style={sheetStyles.sparklesSvg}
                >
                  <Path
                    d="M34,12 L36,17 L41,19 L36,21 L34,26 L32,21 L27,19 L32,17 Z"
                    fill="#FDE068"
                  />
                  <Path
                    d="M74,22 L75.5,25.5 L79,27 L75.5,28.5 L74,32 L72.5,28.5 L69,27 L72.5,25.5 Z"
                    fill="#FDE068"
                  />
                  <Path
                    d="M112,8 L113.5,11.5 L117,13 L113.5,14.5 L112,18 L110.5,14.5 L107,13 L110.5,11.5 Z"
                    fill="#F4C430"
                    opacity={0.8}
                  />
                  <Circle cx="52" cy="14" r="2" fill="#FDE068" />
                  <Circle cx="96" cy="24" r="1.5" fill="#F4C430" opacity={0.65} />
                </Svg>

                <Svg
                  width={94}
                  height={78}
                  viewBox="0 0 100 84"
                  style={sheetStyles.bucketSvg}
                >
                  <Ellipse
                    cx="52"
                    cy="78"
                    rx="30"
                    ry="4"
                    fill="#E6B800"
                    opacity={0.35}
                  />

                  <G>
                    <Rect x="28" y="18" width="16" height="22" rx="4" fill="#FFA726" />
                    <Rect x="33" y="11" width="6" height="8" rx="1.5" fill="#FB8C00" />
                    <Path d="M24,9 L40,7 L41,12 L29,12 L24,14 Z" fill="#FFB74D" />
                    <Path
                      d="M29,12 L26,16"
                      stroke="#FB8C00"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </G>

                  <Rect x="43" y="24" width="12" height="14" rx="4" fill="#FFCA28" />

                  <G>
                    <Rect x="54" y="19" width="17" height="23" rx="4" fill="#039BE5" />
                    <Rect x="59" y="11" width="6" height="9" rx="1.5" fill="#0277BD" />
                    <Path d="M54,7 L71,10 L70,14 L57,12 Z" fill="#29B6F6" />
                    <Path
                      d="M67,13 L71,17"
                      stroke="#0277BD"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </G>

                  <Path
                    d="M23,36 L77,36 L71,72 C70.5,75.5 67.5,77.5 64,77.5 L36,77.5 C32.5,77.5 29.5,75.5 29,72 Z"
                    fill="#F4C430"
                  />
                  <Path
                    d="M28,40 L33,73 L41,73 L37,40 Z"
                    fill="#FFD84D"
                    opacity={0.7}
                  />
                  <Rect x="20" y="32" width="60" height="7" rx="3.5" fill="#FFE066" />
                  <Rect
                    x="21"
                    y="36.5"
                    width="58"
                    height="2"
                    rx="1"
                    fill="#E0A800"
                    opacity={0.35}
                  />

                  <Path
                    d="M22,38 C12,41 12,56 26,60"
                    fill="none"
                    stroke="#D99B00"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />

                  <Path
                    d="M48,32 C54,28 69,28 74,34 L77,63 C77,66 74,67 70,66 L61,64 L54,66 C51,67 49,64 49,61 Z"
                    fill="#1E88E5"
                  />
                  <Path
                    d="M57,33 L58,64"
                    stroke="#1565C0"
                    strokeWidth="2"
                    opacity={0.5}
                  />
                  <Path
                    d="M66,34 L67,64"
                    stroke="#42A5F5"
                    strokeWidth="2"
                    opacity={0.65}
                  />
                </Svg>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Popups (Festive & Offers) */}
      <Modal
        visible={!isInitialLoading && showPopup && !!popupType}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPopup(false)}
      >
        <Pressable
          style={popupStyles.overlay}
          onPress={() => {
            if (popupType === "APP_POPUP" && activeOffers.length > 0) {
              setPopupType("OFFERS");
            } else {
              setShowPopup(false);
            }
          }}
        >
          <AnimatedGradientBorder
            borderRadius={20}
            borderWidth={2}
            animationSpeed={3}
            style={{ width: popupType === "APP_POPUP" ? POPUP_WIDTH : "90%" }}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={[
                popupStyles.container,
                { backgroundColor: theme.background },
              ]}
            >
              <Pressable
                style={popupStyles.closeBtn}
                onPress={() => {
                  if (popupType === "APP_POPUP" && activeOffers.length > 0) {
                    setPopupType("OFFERS");
                  } else {
                    setShowPopup(false);
                  }
                }}
              >
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>

              {popupType === "APP_POPUP" ? (
                <View>
                  <FlatList
                    ref={popupSliderRef}
                    data={appPopups}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(e) =>
                      setPopupIndex(
                        Math.round(e.nativeEvent.contentOffset.x / POPUP_WIDTH),
                      )
                    }
                    renderItem={({ item }) => (
                      <View style={{ width: POPUP_WIDTH }}>
                        {item.image_url ? (
                          <Image
                            source={{ uri: item.image_url }}
                            style={popupStyles.appImage}
                          />
                        ) : (
                          <View
                            style={[
                              popupStyles.appImage,
                              { backgroundColor: theme.surfaceVariant },
                            ]}
                          />
                        )}
                        <View style={popupStyles.appContent}>
                          <Text
                            style={[
                              popupStyles.appTitle,
                              { color: theme.text },
                            ]}
                          >
                            {item.title}
                          </Text>
                          {item.description && (
                            <Text
                              style={[
                                popupStyles.appDesc,
                                { color: theme.textLight },
                              ]}
                            >
                              {item.description}
                            </Text>
                          )}
                        </View>
                      </View>
                    )}
                  />
                  {appPopups.length > 1 && (
                    <View style={popupStyles.dotsRow}>
                      {appPopups.map((_, i) => (
                        <View
                          key={i}
                          style={[
                            popupStyles.pDot,
                            i === popupIndex && {
                              backgroundColor: theme.primary,
                              width: 18,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                <View style={popupStyles.offersView}>
                  <View
                    style={[
                      popupStyles.offHeader,
                      { backgroundColor: theme.primary },
                    ]}
                  >
                    <Text style={popupStyles.offHeaderText}>
                      🎉 Special Offers
                    </Text>
                  </View>
                  {activeOffers.map((off, i) => (
                    <Pressable
                      key={i}
                      style={[
                        popupStyles.offItem,
                        { borderBottomColor: theme.border },
                      ]}
                      onPress={async () => {
                        setShowPopup(false);
                        const matchingSvc = services.find(
                          (s) => s.title === off.title,
                        );
                        if (matchingSvc) {
                          await setClaimedOffer({
                            type: "GENERIC_OFFER",
                            serviceId: matchingSvc.id,
                            serviceTitle: matchingSvc.title,
                            offerPercentage: off.offer_percentage || 40,
                            offerPrice:
                              (off as any).offer_price ||
                              (off as any).fixed_price,
                            claimedAt: new Date().toISOString(),
                          });
                          navigation.navigate("ServiceDetail", {
                            service: matchingSvc,
                          });
                        }
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={popupStyles.offType}>
                          {off.service_type}
                        </Text>
                        <Text
                          style={[popupStyles.offTitle, { color: theme.text }]}
                        >
                          {off.title}
                        </Text>
                      </View>
                      <View
                        style={[
                          popupStyles.offBadge,
                          {
                            backgroundColor: theme.primary + "20",
                            borderColor: theme.primary,
                          },
                        ]}
                      >
                        <Text
                          style={{ color: theme.primary, fontWeight: "800" }}
                        >
                          {off.offer_percentage}% OFF
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                  <Pressable
                    style={[
                      popupStyles.footerBtn,
                      { backgroundColor: theme.primary },
                    ]}
                    onPress={() => setShowPopup(false)}
                  >
                    <Text style={{ fontWeight: "700" }}>Browse Services</Text>
                  </Pressable>
                </View>
              )}
            </Pressable>
          </AnimatedGradientBorder>
        </Pressable>
      </Modal>

      {/* Welcome Reward Popup */}
      <Modal
        visible={!isInitialLoading && showWelcomePopup}
        transparent
        animationType="slide"
        onRequestClose={() => setShowWelcomePopup(false)}
      >
        <Pressable
          style={popupStyles.overlay}
          onPress={() => setShowWelcomePopup(false)}
        >
          <View
            style={[
              popupStyles.welcomeCard,
              { backgroundColor: theme.background },
            ]}
          >
            <View style={popupStyles.rewardIconContainer}>
              <Ionicons name="gift" size={50} color={COLORS.saffron} />
            </View>
            <Text style={[popupStyles.welcomeTitle, { color: theme.text }]}>
              Welcome Reward! 🎉
            </Text>
            <Text style={[popupStyles.welcomeDesc, { color: theme.textLight }]}>
              Thanks for joining us! Here is your ₹50 reward for using a
              referral code.
            </Text>
            <View
              style={[
                popupStyles.couponBox,
                { backgroundColor: theme.surfaceVariant },
              ]}
            >
              <Text style={[popupStyles.couponCodeText, { color: theme.text }]}>
                {welcomeCoupon}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  Clipboard.setString(welcomeCoupon);
                  showToast("Code copied!", "success");
                }}
              >
                <Ionicons name="copy-outline" size={24} color={theme.primary} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[
                popupStyles.footerBtn,
                {
                  backgroundColor: theme.primary,
                  width: "100%",
                  margin: 0,
                  marginTop: 24,
                },
              ]}
              onPress={() => setShowWelcomePopup(false)}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
                Great, Thanks!
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* 40% OFF Post-Signup Service Claim Popup */}
      <Modal
        visible={!isInitialLoading && showSignupOfferPopup}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSignupOfferPopup(false)}
      >
        <Pressable
          style={popupStyles.overlay}
          onPress={() => setShowSignupOfferPopup(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              popupStyles.signupCard,
              { backgroundColor: theme.background },
            ]}
          >
            {/* Header Row */}
            <View style={popupStyles.signupHeaderRow}>
              <View
                style={[
                  popupStyles.offerBadgeTag,
                  {
                    backgroundColor: COLORS.saffron + "20",
                    borderColor: COLORS.saffron,
                  },
                ]}
              >
                <Ionicons name="sparkles" size={16} color={COLORS.saffron} />
                <Text
                  style={[
                    popupStyles.offerBadgeText,
                    { color: COLORS.saffron },
                  ]}
                >
                  40% OFF UNLOCKED
                </Text>
              </View>
              <Pressable
                onPress={() => setShowSignupOfferPopup(false)}
                style={[
                  popupStyles.iconCloseBtn,
                  { backgroundColor: theme.surfaceVariant || "#F0F0F0" },
                ]}
              >
                <Ionicons name="close" size={20} color={theme.text} />
              </Pressable>
            </View>

            {/* Icon Banner */}
            <View style={popupStyles.giftIconContainer}>
              <Ionicons
                name="sparkles-sharp"
                size={42}
                color={COLORS.saffron}
              />
            </View>

            {/* Title */}
            <Text style={[popupStyles.signupModalTitle, { color: theme.text }]}>
              Claim Your 40% OFF! 🎉
            </Text>

            {/* Selected Service Highlight Box */}
            <View
              style={[
                popupStyles.serviceHighlightCard,
                {
                  backgroundColor: theme.surfaceVariant || "#F8FAFC",
                  borderColor: theme.primary + "40",
                },
              ]}
            >
              <Text
                style={[
                  popupStyles.serviceHighlightLabel,
                  { color: theme.textLight },
                ]}
              >
                Selected Service Discount:
              </Text>
              <Text
                style={[
                  popupStyles.serviceHighlightTitle,
                  { color: theme.primary },
                ]}
              >
                {signupOfferInfo?.title || "Selected Service"}
              </Text>
              <View
                style={[
                  popupStyles.discountPill,
                  { backgroundColor: theme.primary },
                ]}
              >
                <Text style={popupStyles.discountPillText}>
                  40% OFF Discount Active
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <TouchableOpacity
              style={[
                popupStyles.signupPrimaryBtn,
                { backgroundColor: theme.primary, marginTop: 10 },
              ]}
              onPress={handleGoToSignupService}
              activeOpacity={0.85}
            >
              <Text style={popupStyles.signupPrimaryBtnText}>Claim Offer</Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color="#FFFFFF"
                style={{ marginLeft: 6 }}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                popupStyles.signupSecondaryBtn,
                { borderColor: theme.border || "#E2E8F0" },
              ]}
              onPress={() => setShowSignupOfferPopup(false)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  popupStyles.signupSecondaryBtnText,
                  { color: theme.textLight },
                ]}
              >
                Browse Services
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Promotional Banner Selected Service Modal */}
      <Modal
        visible={showServiceSelectModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowServiceSelectModal(false)}
      >
        <Pressable
          style={popupStyles.overlay}
          onPress={() => setShowServiceSelectModal(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              sheetStyles.sheetContainer,
              {
                backgroundColor: theme.background,
                position: "absolute",
                bottom: 0,
                width: "100%",
                padding: 24,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
              },
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Text
                style={{ fontSize: 20, fontWeight: "800", color: theme.text }}
              >
                Special Offer
              </Text>
              <Pressable
                onPress={() => setShowServiceSelectModal(false)}
                style={[
                  popupStyles.iconCloseBtn,
                  { backgroundColor: theme.surfaceVariant || "#F0F0F0" },
                ]}
              >
                <Ionicons name="close" size={20} color={theme.text} />
              </Pressable>
            </View>

            <Text
              style={{ fontSize: 14, color: theme.textLight, marginBottom: 20 }}
            >
              Select a service to use this offer. Only ONE service can be
              selected.
            </Text>

            {loadingPromoServices ? (
              <View style={{ paddingVertical: 40, alignItems: "center" }}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={{ marginTop: 12, color: theme.textLight }}>
                  Loading services...
                </Text>
              </View>
            ) : promoBannerServices.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: "center" }}>
                <Text style={{ color: theme.textLight }}>
                  No services available for this offer.
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: height * 0.4, marginBottom: 20 }}>
                {promoBannerServices.map((svc) => {
                  const isSelected = selectedPromoServiceId === svc.id;
                  return (
                    <TouchableOpacity
                      key={svc.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        borderWidth: 1,
                        borderColor: isSelected
                          ? theme.primary
                          : theme.border || "#E2E8F0",
                        borderRadius: 12,
                        marginBottom: 10,
                        backgroundColor: isSelected
                          ? theme.primary + "10"
                          : "transparent",
                      }}
                      onPress={() => setSelectedPromoServiceId(svc.id)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 2,
                          borderColor: isSelected ? theme.primary : "#CBD5E1",
                          marginRight: 12,
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        {isSelected && (
                          <View
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 5,
                              backgroundColor: theme.primary,
                            }}
                          />
                        )}
                      </View>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: isSelected ? "700" : "500",
                          color: theme.text,
                        }}
                      >
                        {svc.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <View style={{ flexDirection: "row", gap: 12, marginTop: "auto" }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: theme.border || "#E2E8F0",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={() => setShowServiceSelectModal(false)}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: theme.textLight,
                  }}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 14,
                  backgroundColor: selectedPromoServiceId
                    ? theme.primary
                    : "#E2E8F0",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={handleSelectedServiceClaim}
                disabled={!selectedPromoServiceId || loadingPromoServices}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: selectedPromoServiceId ? "#FFFFFF" : "#94A3B8",
                  }}
                >
                  Claim Offer
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Login Required Popup for Banners */}
      <Modal
        visible={showLoginPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLoginPrompt(false)}
      >
        <Pressable
          style={popupStyles.overlay}
          onPress={() => setShowLoginPrompt(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              popupStyles.container,
              {
                backgroundColor: theme.background,
                width: POPUP_WIDTH,
                padding: 24,
              },
            ]}
          >
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: "rgba(244, 196, 48, 0.2)",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <Ionicons
                  name="person-outline"
                  size={32}
                  color={COLORS.saffron}
                />
              </View>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "800",
                  color: theme.text,
                  marginBottom: 8,
                  textAlign: "center",
                }}
              >
                Login Required
              </Text>
              <Text
                style={{
                  fontSize: 14,
                  color: theme.textLight,
                  textAlign: "center",
                  marginBottom: 24,
                  lineHeight: 20,
                }}
              >
                Please login or create an account to continue and claim this
                promotional offer.
              </Text>

              <TouchableOpacity
                style={{
                  width: "100%",
                  backgroundColor: theme.primary,
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: "center",
                  marginBottom: 12,
                }}
                onPress={() => {
                  setShowLoginPrompt(false);
                  navigation.navigate("Login");
                }}
              >
                <Text
                  style={{ fontSize: 15, fontWeight: "700", color: "#FFFFFF" }}
                >
                  Login / Sign Up
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  width: "100%",
                  paddingVertical: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: theme.border,
                  alignItems: "center",
                }}
                onPress={() => setShowLoginPrompt(false)}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: theme.textLight,
                  }}
                >
                  Close
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Floating Go Up Button */}

      {showGoUp && (
        <TouchableOpacity
          style={[
            goUpStyles.goUpBtn,
            { backgroundColor: theme.background, borderColor: theme.border },
          ]}
          onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          activeOpacity={0.85}
        >
          <Ionicons name="arrow-up" size={24} color={COLORS.saffron} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  homeSearchContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  homeSearchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
  },
  dots: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
  },
  dot: { height: 8, borderRadius: 4 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  titleBar: {
    width: 4,
    height: 22,
    backgroundColor: COLORS.saffron,
    borderRadius: 2,
  },
  titleText: { fontSize: 20, fontWeight: "800" },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 16,
    marginTop: 24,
    marginBottom: 16,
  },
  gridContainer: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 4,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 10,
    rowGap: 12,
  },
  searchResultsSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  searchResultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  searchResultsTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  clearSearchText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#D97706",
  },
  emptySearchContainer: {
    marginTop: 48,
    alignItems: "center",
  },
  emptySearchText: {
    marginTop: 12,
    fontSize: 15,
  },
  searchResultsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 4,
  },
  categoryCardShadow: {
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryCardInner: {
    flex: 1,
    borderRadius: 15,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
  },
  categoryCardImage: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: "68%",
  },
  categoryCardFade: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: "70%",
    zIndex: 1,
  },
  categoryCardTextContainer: {
    width: "54%",
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 10,
    justifyContent: "center",
    zIndex: 2,
  },
  categoryCardTitle: {
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  categoryCardArrowBtn: {
    position: "absolute",
    bottom: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#111111",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 3,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 4,
  },
  mainCategoryCard: {
    alignItems: "center",
  },
  mainCategoryImageShadow: {
    borderRadius: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  mainCategoryImageInner: {
    width: "100%",
    height: "100%",
    borderRadius: 16,
    overflow: "hidden",
  },
  mainCategoryImage: {
    width: "100%",
    height: "100%",
  },
  mainCategoryTitle: {
    marginTop: 7,
    width: "100%",
    paddingHorizontal: 4,
    textAlign: "center",
    fontWeight: "700",
    letterSpacing: -0.2,
  },
});

const popupStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  container: { borderRadius: 20, overflow: "hidden" },
  closeBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 20,
    backgroundColor: "rgba(0,0,0,0.4)",
    borderRadius: 20,
    padding: 4,
  },
  appImage: { width: "100%", height: 200 },
  appContent: { padding: 20, alignItems: "center" },
  appTitle: { fontSize: 18, fontWeight: "800", textAlign: "center" },
  appDesc: { fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 18 },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    paddingBottom: 16,
    gap: 6,
  },
  pDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#ccc" },
  offersView: { width: "100%" },
  offHeader: { padding: 16, alignItems: "center" },
  offHeaderText: { fontSize: 18, fontWeight: "800", color: "#000" },
  offItem: {
    flexDirection: "row",
    padding: 16,
    borderBottomWidth: 1,
    alignItems: "center",
  },
  offType: { fontSize: 10, color: "#999", fontWeight: "700" },
  offTitle: { fontSize: 14, fontWeight: "700", marginTop: 2 },
  offBadge: { padding: 6, borderRadius: 8, borderWidth: 1 },
  footerBtn: {
    margin: 16,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  welcomeCard: {
    width: "85%",
    padding: 24,
    borderRadius: 24,
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  rewardIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(244, 196, 48, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 10,
  },
  welcomeDesc: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  couponBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    padding: 16,
    borderRadius: 16,
    borderStyle: "dashed",
    borderWidth: 2,
    borderColor: COLORS.saffron,
  },
  couponCodeText: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1,
  },
  signupCard: {
    width: "88%",
    padding: 22,
    borderRadius: 24,
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  signupHeaderRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  offerBadgeTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  offerBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  iconCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  giftIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(244, 196, 48, 0.18)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  signupModalTitle: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 14,
  },
  serviceHighlightCard: {
    width: "100%",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    marginBottom: 14,
  },
  serviceHighlightLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  serviceHighlightTitle: {
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  discountPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  signupModalDesc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  signupPrimaryBtn: {
    flexDirection: "row",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    elevation: 2,
  },
  signupPrimaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  signupSecondaryBtn: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  signupSecondaryBtnText: {
    fontSize: 13,
    fontWeight: "600",
  },
});

const sheetStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },

  sheetContainer: {
    width: "100%",
    maxHeight: height * 0.85,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 24,
    paddingBottom: 40,
    overflow: "hidden",
  },

  categorySheetContainer: {
    width: "100%",
    maxHeight: height * 0.88,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    overflow: "hidden",
  },

  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D1D5DB",
    alignSelf: "center",
    marginBottom: 10,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 20,
    gap: 12,
  },

  headerImageContainer: {
    width: 54,
    height: 54,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  headerFallbackIcon: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: "#FFF8DC",
    justifyContent: "center",
    alignItems: "center",
  },

  headerImage: {
    width: 54,
    height: 54,
  },

  headerTextContainer: {
    flex: 1,
    justifyContent: "center",
  },

  title: {
    fontSize: 19,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.2,
  },

  subtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#6B7280",
    marginTop: 2,
  },

  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 2,
  },

  closeButtonPressed: {
    backgroundColor: "#E5E7EB",
  },

  scrollView: {
    flexShrink: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
  },

  emptyText: {
    color: "#6B7280",
    textAlign: "center",
    paddingVertical: 32,
    fontSize: 14,
  },

  categoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 12,
  },

  footerContainer: {
    width: "100%",
    position: "relative",
    justifyContent: "flex-end",
  },

  footerContent: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 18,
  },

  sparklesSvg: {
    marginBottom: 22,
  },

  bucketSvg: {
    marginRight: 2,
    marginBottom: 2,
  },
});

const goUpStyles = StyleSheet.create({
  goUpBtn: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
