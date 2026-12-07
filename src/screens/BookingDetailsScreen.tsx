import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  RouteProp,
  useIsFocused,
  useNavigation,
} from "@react-navigation/native";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLanguage } from "../context/LanguageContext";
import { useNotification } from "../hooks/useNotification";
import {
  cancelCustomerBooking,
  getCustomerBookingChecklist,
  getCustomerBookingDetails,
  getCustomerBookingReview,
  getCustomerServices,
  submitCustomerBookingChecklist,
  submitCustomerBookingReview,
} from "../lib/customerApi";
import { processPayment } from "../lib/paymentService";
import { RootStackParamList } from "../navigation/AppNavigator";

type Props = {
  route: RouteProp<RootStackParamList, "BookingDetails">;
};

type ChecklistItem = {
  id?: string;
  booking_id?: string;
  task_index: number;
  task_title: string;
  customer_completed?: boolean;
  partner_verified?: boolean;
};

type FallbackChecklistChoice = "completed" | "pending";

const FALLBACK_COMPLETED_OPTION = "All works has been completed by partner";
const FALLBACK_PENDING_OPTION = "Works are still pending";

import { Ionicons } from "@expo/vector-icons";
import AnimatedGradientBorder from "../components/AnimatedGradientBorder";
import ChecklistSuccessModal from "../components/ChecklistSuccessModal";
import LoadingOverlay from "../components/LoadingOverlay";
import ReviewModal from "../components/ReviewModal";
import { useTheme } from "../context/ThemeContext";
import { useBottomNavPadding } from "../hooks/useBottomNavPadding";

export default function BookingDetailsScreen({ route }: Props) {
  const { booking: initialBooking } = route.params;
  const { t } = useLanguage();
  const { theme, isDark } = useTheme();
  const { showAlert, showToast } = useNotification();
  const [booking, setBooking] = useState(initialBooking);
  const normalizedWorkStatus = String(booking?.work_status || "")
    .trim()
    .toUpperCase();
  const [isEligibleToCancel, setIsEligibleToCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancellationDetails, setCancellationDetails] = useState<{
    fee: number;
    refund_amount: number;
    is_free: boolean;
    hours_until_service: number;
    total_amount?: number;
    paid_amount?: number;
  } | null>(null);
  const [fetchingFees, setFetchingFees] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [initialLoadedBookingId, setInitialLoadedBookingId] = useState<
    string | null
  >(null);

  const isInitialLoading =
    Boolean(initialBooking?.id) &&
    initialLoadedBookingId !== String(initialBooking.id);
  // const navigation = useNavigation();
  const navigation = useNavigation<any>();

  const bottomNavPadding = useBottomNavPadding();

  // Checklist reminder
  const isFocused = useIsFocused();

  const scrollViewRef = useRef<ScrollView>(null);
  const checklistPositionRef = useRef(0);

  const shownRemindersRef = useRef<Set<string>>(new Set());

  const [showChecklistReminder, setShowChecklistReminder] = useState(false);

  const [verifiedBookingId, setVerifiedBookingId] = useState<string | null>(
    null,
  );

  const reminderProgress = useRef(new Animated.Value(1)).current;

  // Staff Details State
  const [staffName, setStaffName] = useState<string | null>(
    initialBooking?.assigned_staff_name || null,
  );
  const [staffPhone, setStaffPhone] = useState<string | null>(
    initialBooking?.assigned_staff_phone || null,
  );

  // When staff is assigned, cancel option must be hidden
  const isStaffAssigned = Boolean(
    booking?.assigned_staff_email ||
    booking?.assigned_staff_id ||
    booking?.assigned_staff_name ||
    staffName,
  );

  // Review State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [review, setReview] = useState<{
    rating: number;
    comment: string;
  } | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Automatically refresh booking while screen is active
  useEffect(() => {
    if (!initialBooking?.id || !isFocused) return;

    let active = true;
    let refreshTimer: ReturnType<typeof setTimeout>;

    const fetchLatest = async () => {
      try {
        const { booking: latestBooking, staff } =
          await getCustomerBookingDetails(initialBooking.id);

        if (!active) return;

        if (latestBooking) {
          setBooking(latestBooking);
          setVerifiedBookingId(String(initialBooking.id));
        }

        if (staff) {
          if (staff.name) setStaffName(staff.name);
          if (staff.phone) setStaffPhone(staff.phone);
        }
      } catch (err) {
        console.log("[CUSTOMER FASTAPI] fetchLatest error:", err);
      } finally {
        if (active) {
          setInitialLoadedBookingId(String(initialBooking.id));

          refreshTimer = setTimeout(fetchLatest, 5000);
        }
      }
    };

    fetchLatest();

    return () => {
      active = false;
      clearTimeout(refreshTimer);
    };
  }, [initialBooking?.id, isFocused]);

  // 🟢 Service Checklist Feature
  const [checklist, setChecklist] = useState<Record<number, boolean>>({});
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [checklistLoading, setChecklistLoading] = useState(false);
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const [checklistFetched, setChecklistFetched] = useState(false);
  const [selectedFallbackOption, setSelectedFallbackOption] =
    useState<FallbackChecklistChoice | null>(null);
  const [submittingChecklist, setSubmittingChecklist] = useState(false);
  const [isChecklistSubmitted, setIsChecklistSubmitted] = useState(false);
  const [showChecklistSuccessModal, setShowChecklistSuccessModal] =
    useState(false);
  const bookingChecklistSubmittedRef = useRef(booking?.checklist_submitted);
  const underReviewFetchedBookingRef = useRef<string | null>(null);

  useEffect(() => {
    bookingChecklistSubmittedRef.current = booking?.checklist_submitted;
    if (
      String(booking?.checklist_submitted || "")
        .trim()
        .toUpperCase() === "TRUE"
    ) {
      setIsChecklistSubmitted(true);
    }
  }, [booking?.checklist_submitted]);

  const isFallbackMode =
    checklistFetched && !checklistError && checklistItems.length === 0;

  // Show checklist reminder only once per booking
  useEffect(() => {
    const bookingId = String(booking?.id || "");

    const remoteSubmitted =
      String(booking?.checklist_submitted || "")
        .trim()
        .toUpperCase() === "TRUE";

    if (
      !isFocused ||
      isInitialLoading ||
      !bookingId ||
      verifiedBookingId !== bookingId ||
      normalizedWorkStatus !== "UNDER_REVIEW" ||
      isChecklistSubmitted ||
      remoteSubmitted ||
      submittingChecklist ||
      showChecklistSuccessModal
    ) {
      setShowChecklistReminder(false);
      return;
    }

    if (shownRemindersRef.current.has(bookingId)) {
      return;
    }

    let active = true;

    const checkAndShowReminder = async () => {
      const reminderKey = `booking_checklist_reminder_${bookingId}`;

      try {
        const [alreadyShown, submitted] = await Promise.all([
          AsyncStorage.getItem(reminderKey),
          AsyncStorage.getItem(`booking_checklist_submitted_${bookingId}`),
        ]);

        if (!active) return;

        if (
          alreadyShown === "true" ||
          submitted === "true" ||
          shownRemindersRef.current.has(bookingId)
        ) {
          return;
        }

        shownRemindersRef.current.add(bookingId);

        setShowChecklistReminder(true);

        await AsyncStorage.setItem(reminderKey, "true");
      } catch (error) {
        console.warn("Checklist reminder error:", error);
      }
    };

    checkAndShowReminder();

    return () => {
      active = false;
    };
  }, [
    booking.id,
    booking.checklist_submitted,
    normalizedWorkStatus,
    verifiedBookingId,
    isFocused,
    isInitialLoading,
    isChecklistSubmitted,
    submittingChecklist,
    showChecklistSuccessModal,
  ]);

  // Automatically close the reminder after two seconds
  useEffect(() => {
    if (!showChecklistReminder) return;

    reminderProgress.setValue(1);

    const animation = Animated.timing(reminderProgress, {
      toValue: 0,
      duration: 2000,
      useNativeDriver: false,
    });

    animation.start();

    const timer = setTimeout(() => {
      setShowChecklistReminder(false);

      scrollViewRef.current?.scrollTo({
        y: Math.max(0, checklistPositionRef.current - 15),
        animated: true,
      });
    }, 2000);

    return () => {
      clearTimeout(timer);
      animation.stop();
    };
  }, [showChecklistReminder, reminderProgress]);

  const services = React.useMemo(() => {
    if (!booking.services) return [];
    if (typeof booking.services === "string") {
      try {
        return JSON.parse(booking.services);
      } catch {
        return [];
      }
    }
    return Array.isArray(booking.services) ? booking.services : [];
  }, [booking.services]);

  const loadChecklist = React.useCallback(async () => {
    if (!booking?.id) return;
    const bookingId = String(booking.id);

    setChecklistLoading(true);
    setChecklistError(null);

    try {
      // 1. Local cache
      const [stored, localSubmitted] = await Promise.all([
        AsyncStorage.getItem(`booking_checklist_${bookingId}`),
        AsyncStorage.getItem(`booking_checklist_submitted_${bookingId}`),
      ]);

      let localChecklistMap: Record<number, boolean> = {};
      if (stored) {
        try {
          localChecklistMap = JSON.parse(stored) || {};
        } catch {
          localChecklistMap = {};
        }
      }

      const isLocallySubmitted = localSubmitted === "true";
      if (isLocallySubmitted) {
        setIsChecklistSubmitted(true);
      }

      // 2. Remote flag (uppercase text) — source of truth across devices
      let remoteSubmitted = bookingChecklistSubmittedRef.current;
      if (!remoteSubmitted) {
        try {
          const details = await getCustomerBookingDetails(bookingId);
          remoteSubmitted = details?.booking?.checklist_submitted;
        } catch (err) {
          console.log(
            "Error checking checklist status via customer API:",
            err,
          );
        }
      }

      const isRemotelySubmitted =
        String(remoteSubmitted || "").toUpperCase() === "TRUE";

      if (isRemotelySubmitted) {
        setIsChecklistSubmitted(true);
        await AsyncStorage.setItem(
          `booking_checklist_submitted_${bookingId}`,
          "true",
        );
      }

      const submitted = isLocallySubmitted || isRemotelySubmitted;

      // 3. Fetch dynamic checklist (saved items first, otherwise Admin template)
      const remoteItems = await getCustomerBookingChecklist(bookingId);
      const normalizedItems: ChecklistItem[] = (
        Array.isArray(remoteItems) ? remoteItems : []
      )
        .map((item: any, idx: number) => ({
          ...item,
          task_index:
            typeof item?.task_index === "number" ? item.task_index : idx,
          task_title: String(item?.task_title || item?.title || "").trim(),
        }))
        .filter((item) => Boolean(item.task_title));

      // Preserve submitted fallback selection across reloads/devices
      if (
        submitted &&
        normalizedItems.length === 1 &&
        (normalizedItems[0].task_title === FALLBACK_COMPLETED_OPTION ||
          normalizedItems[0].task_title === FALLBACK_PENDING_OPTION)
      ) {
        setChecklistItems([]);
        setSelectedFallbackOption(
          normalizedItems[0].task_title === FALLBACK_COMPLETED_OPTION
            ? "completed"
            : "pending",
        );
        setChecklistFetched(true);
        return;
      }

      setChecklistItems(normalizedItems);
      if (normalizedItems.length > 0) {
        setSelectedFallbackOption(null);
      }

      const hasSavedRows = normalizedItems.some(
        (item) => Boolean(item.id) || Boolean(item.booking_id),
      );

      if (submitted || hasSavedRows) {
        const dbMap: Record<number, boolean> = {};
        normalizedItems.forEach((item) => {
          dbMap[item.task_index] = Boolean(item.customer_completed);
        });
        setChecklist(
          submitted ? dbMap : { ...dbMap, ...localChecklistMap },
        );
      } else {
        setChecklist(localChecklistMap);
      }

      setChecklistFetched(true);
    } catch (e: any) {
      console.warn("Failed to load checklist", e);
      setChecklistError(
        e?.message || "Unable to fetch service checklist. Please try again.",
      );
      setChecklistFetched(false);
    } finally {
      setChecklistLoading(false);
    }
  }, [booking?.id]);

  useEffect(() => {
    if (!booking?.id) return;
    underReviewFetchedBookingRef.current = null;
    setChecklistFetched(false);
    setChecklistError(null);
    setSelectedFallbackOption(null);
    loadChecklist();
  }, [booking?.id, loadChecklist]);

  useEffect(() => {
    if (!booking?.id) return;
    const bookingId = String(booking.id);
    if (
      normalizedWorkStatus === "UNDER_REVIEW" &&
      underReviewFetchedBookingRef.current !== bookingId
    ) {
      underReviewFetchedBookingRef.current = bookingId;
      if (!checklistFetched || checklistError) {
        loadChecklist();
      }
    }
  }, [
    booking?.id,
    normalizedWorkStatus,
    checklistFetched,
    checklistError,
    loadChecklist,
  ]);

  const handlePayRemainingAmount = async () => {
    if (processingPayment) return;
    const remaining = Number(booking?.remaining_amount || 0);
    if (remaining <= 0) {
      showToast("No remaining balance due", "info");
      return;
    }
    setProcessingPayment(true);
    try {
      const payment = await processPayment(
        remaining,
        {
          firstName: booking.customer_name?.split(" ")[0] || "",
          lastName: booking.customer_name?.split(" ").slice(1).join(" ") || "",
          email: booking.email || "",
          phone: booking.customer_phone || booking.phone_number || "",
          address: booking.full_address || "",
          city: "",
          region: "",
          zip: "",
        },
        booking.id,
        "REMAINING",
      );
      if (payment.success) {
        showToast("Payment Successful!", "success");
        setBooking((prev: any) => ({
          ...prev,
          remaining_amount: 0,
          paid_amount: Number(prev.paid_amount || 0) + remaining,
          payment_status: "paid",
        }));
        setTimeout(() => onRefresh(), 2000);
      } else {
        showAlert({
          type: "error",
          title: "Payment Failed",
          message: "Payment could not be completed.",
        });
      }
    } catch (err: any) {
      showAlert({
        type: "error",
        title: "Payment Failed",
        message: "An error occurred during payment.",
      });
    } finally {
      setProcessingPayment(false);
    }
  };

  const toggleChecklistItem = async (taskIndex: number) => {
    if (isChecklistSubmitted) return;

    if (Number(booking?.remaining_amount || 0) > 0) {
      Alert.alert(
        "Payment Required",
        `Please pay the remaining amount of ₹${booking.remaining_amount} before checking off items.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: `Pay ₹${booking.remaining_amount}`,
            onPress: () => handlePayRemainingAmount(),
          },
        ],
      );
      return;
    }

    try {
      setChecklist((prev) => {
        const updated = { ...prev, [taskIndex]: !prev[taskIndex] };
        AsyncStorage.setItem(
          `booking_checklist_${booking.id}`,
          JSON.stringify(updated),
        ).catch((e) => {
          console.warn("Failed to save checklist", e);
        });
        return updated;
      });
    } catch (e) {
      console.warn("Failed to toggle checklist item", e);
    }
  };

  const handleSelectFallbackOption = (choice: FallbackChecklistChoice) => {
    if (isChecklistSubmitted) return;

    if (Number(booking?.remaining_amount || 0) > 0) {
      Alert.alert(
        "Payment Required",
        `Please pay the remaining amount of ₹${booking.remaining_amount} before checking off items.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: `Pay ₹${booking.remaining_amount}`,
            onPress: () => handlePayRemainingAmount(),
          },
        ],
      );
      return;
    }

    setSelectedFallbackOption(choice);
  };

  const handleCustomerSubmit = async () => {
    if (Number(booking?.remaining_amount || 0) > 0) {
      Alert.alert(
        "Payment Required",
        `Please pay the remaining amount of ₹${booking.remaining_amount} before submitting the checklist.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: `Pay ₹${booking.remaining_amount}`,
            onPress: () => handlePayRemainingAmount(),
          },
        ],
      );
      return;
    }

    if (checklistLoading || checklistError || !checklistFetched) {
      return;
    }

    if (isFallbackMode && !selectedFallbackOption) {
      return;
    }

    try {
      const bookingId = booking?.id;

      // 1. Check if bookingId is missing
      if (!bookingId) {
        Alert.alert("Error", "Booking ID is missing!");
        return;
      }

      setSubmittingChecklist(true);

      const payload = isFallbackMode
        ? [
            {
              booking_id: bookingId,
              task_index: 0,
              task_title:
                selectedFallbackOption === "completed"
                  ? FALLBACK_COMPLETED_OPTION
                  : FALLBACK_PENDING_OPTION,
              customer_completed: selectedFallbackOption === "completed",
            },
          ]
        : checklistItems.map((item, index) => {
            const taskIndex =
              typeof item.task_index === "number" ? item.task_index : index;
            return {
              booking_id: bookingId,
              task_index: taskIndex,
              task_title: item.task_title,
              customer_completed: !!checklist[taskIndex],
            };
          });

      try {
        await submitCustomerBookingChecklist(bookingId, payload);
        setIsChecklistSubmitted(true);
        setBooking((prev: any) => ({
          ...prev,
          checklist_submitted: "TRUE",
        }));
        await AsyncStorage.setItem(
          `booking_checklist_submitted_${bookingId}`,
          "true",
        );

        setShowChecklistSuccessModal(true);
      } catch (chkError: any) {
        console.log("Error details:", chkError.message);
        Alert.alert("Error", "Failed to save: " + chkError.message);
      }
    } catch (err: any) {
      console.log("Submit checklist error:", err);
      Alert.alert(
        "Error",
        "Something went wrong while submitting the checklist!",
      );
    } finally {
      setSubmittingChecklist(false);
    }
  };

  const checklistProgress = checklistItems.filter((item, index) => {
    const taskIndex =
      typeof item.task_index === "number" ? item.task_index : index;
    return !!checklist[taskIndex];
  }).length;

  // Real-time subscription for booking updates (OTPs, staff assignment, etc.)
  // useEffect(() => {
  //   if (!booking.id) return;

  //   const subscription = supabase
  //     .channel(`booking:${booking.id}`)
  //     .on(
  //       'postgres_changes',
  //       {
  //         event: 'UPDATE',
  //         schema: 'public',
  //         table: 'bookings',
  //         filter: `id=eq.${booking.id}`,
  //       },
  //       (payload) => {
  //         console.log('Booking updated:', payload.new);
  //         setBooking(payload.new as typeof booking);
  //       }
  //     )
  //     .subscribe();

  //   return () => {
  //     subscription.unsubscribe();
  //   };
  // }, [booking.id]);

  // 🟢 NEW POLICY: Calculate time difference and deep cleaning status
  const { diffHours, isDeepCleaning } = React.useMemo(() => {
    if (!booking.booking_date || !booking.booking_time)
      return { diffHours: 999, isDeepCleaning: false };
    try {
      const scheduledStr = `${booking.booking_date} ${booking.booking_time}`;
      const scheduledDate = new Date(scheduledStr);
      const now = new Date();
      const diff = (scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60);

      const deep = services.some((s: any) =>
        s.title.toLowerCase().includes("deep cleaning"),
      );

      return { diffHours: diff, isDeepCleaning: deep };
    } catch (e) {
      return { diffHours: 999, isDeepCleaning: false };
    }
  }, [booking.booking_date, booking.booking_time, services]);

  // 🟢 Fetch dynamic cancellation_fee column from services table
  const [serviceCancellationFee, setServiceCancellationFee] = useState<
    number | null
  >(null);

  useEffect(() => {
    const fetchCancellationFee = async () => {
      if (!services || services.length === 0) return;

      const embeddedFee = services.find(
        (s: any) =>
          s.cancellation_fee !== undefined && s.cancellation_fee !== null,
      );
      if (embeddedFee) {
        setServiceCancellationFee(Number(embeddedFee.cancellation_fee));
        return;
      }

      try {
        const allSvcs = await getCustomerServices();
        const ids = services.map((s: any) => s.id).filter(Boolean);
        const titles = services
          .map((s: any) => s.title || s.service_name)
          .filter(Boolean);
        const matched = allSvcs.filter(
          (s: any) => ids.includes(s.id) || titles.includes(s.title),
        );
        const fees = matched
          .map((item: any) => item.cancellation_fee)
          .filter((f: any) => f !== null && f !== undefined)
          .map(Number);
        if (fees.length > 0) {
          setServiceCancellationFee(Math.max(...fees));
        }
      } catch (_) {}
    };

    fetchCancellationFee();
  }, [services]);

  // Check Cancellation Eligibility (Staff assignment closes cancellation)
  useEffect(() => {
    const checkEligibility = () => {
      let clientEligible = true;
      if (
        ["COMPLETED", "CANCELLED", "UNDER_REVIEW"].includes(
          normalizedWorkStatus,
        ) ||
        isStaffAssigned
      ) {
        clientEligible = false;
      }
      setIsEligibleToCancel(clientEligible);
    };
    checkEligibility();
  }, [booking.work_status, isStaffAssigned]);

  const handleCancelBooking = async () => {
    if (!isEligibleToCancel || isStaffAssigned) {
      showAlert({
        type: "info",
        title: isStaffAssigned
          ? "Cancellation Unavailable"
          : t("notifications.cancellationClosed"),
        message: isStaffAssigned
          ? "A service partner has already been assigned to this booking. Cancellations are not permitted after partner assignment."
          : "Cancellation is no longer available for this booking status.",
      });
      return;
    }

    setFetchingFees(true);
    try {
      const fee = diffHours <= 6 ? (isDeepCleaning ? 299 : 99) : 0;
      const actualPaid =
        booking.paid_amount !== undefined && booking.paid_amount !== null
          ? Number(booking.paid_amount)
          : Number(booking.total_amount || 0);
      let data: any = {
        fee: fee,
        is_free: fee === 0,
        total_amount: actualPaid,
        refund_amount: Math.max(0, actualPaid - fee),
        hours_until_service: diffHours,
      };

      // Safely determine the actual paid amount based on the payment plan
      let actualPaidAmount = 0;
      if (booking.paid_amount !== undefined && booking.paid_amount !== null) {
        actualPaidAmount = Number(booking.paid_amount);
      } else {
        // Fallback for older bookings before paid_amount was added
        if (
          booking.payment_plan === "PARTIAL" ||
          booking.payment_status === "partial"
        ) {
          // If it was a partial payment but paid_amount is missing, we assume 0 or handle it gracefully,
          // but we MUST NOT assume they paid the total amount.
          // Ideally, we'd know the exact partial amount, but since we don't, 0 is safer than full refund.
          actualPaidAmount = 0;
        } else {
          actualPaidAmount = Number(booking.total_amount || 0);
        }
      }

      let currentFee = data?.fee || 0;

      // 🟢 Enforce 6-hour policy override in frontend if RPC returns 0
      // Explicitly check for the 6-hour boundary (<= 6 hours)
      if (diffHours <= 6 && (!data || data.fee === 0)) {
        currentFee =
          serviceCancellationFee !== null
            ? serviceCancellationFee
            : isDeepCleaning
              ? 299
              : 99;
      }

      data = {
        ...data,
        fee: currentFee,
        is_free: currentFee === 0,
        total_amount: booking.total_amount,
        paid_amount: actualPaidAmount,
        refund_amount: Math.max(0, actualPaidAmount - currentFee),
        hours_until_service: diffHours,
      };

      setCancellationDetails(data);
      setShowCancelModal(true);
    } catch (err) {
      console.error("Error fetching cancellation details:", err);
      setShowCancelModal(true);
    } finally {
      setFetchingFees(false);
    }
  };

  const confirmCancellation = async () => {
    if (!cancelReason.trim()) {
      showAlert({
        type: "warning",
        title: t("notifications.reasonRequired"),
        message: t("notifications.reasonMessage"),
      });
      return;
    }

    setCancelling(true);

    try {
      await cancelCustomerBooking(booking.id, cancelReason);

      setShowCancelModal(false);
      showToast(t("notifications.bookingCancelled"), "success");
    } catch (err) {
      showAlert({
        type: "error",
        title: t("common.error"),
        message: t("notifications.cancellationFailed"),
      });
      console.error(err);
    } finally {
      setCancelling(false);
    }
  };

  /* ================= REVIEW SYSTEM ================= */

  // Fetch existing review
  useEffect(() => {
    if (normalizedWorkStatus === "COMPLETED") {
      fetchReview();
    }
  }, [booking.id, booking.work_status]);

  const fetchReview = async () => {
    try {
      const revData = await getCustomerBookingReview(booking.id);
      if (revData) {
        setReview(revData);
      }
    } catch (err) {
      console.log("No review found or error fetching:", err);
    }
  };

  const handleRateService = () => {
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (rating: number, comment: string) => {
    setSubmittingReview(true);
    try {
      await submitCustomerBookingReview(booking.id, rating, comment);
      setReview({ rating, comment });
      setShowReviewModal(false);
      showToast(t("review.submitSuccess"), "success");
    } catch (err: any) {
      console.error(err);
      showAlert({
        type: "error",
        title: t("common.error"),
        message: err?.message || t("review.submitError"),
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  /* ================= STAFF DETAILS ================= */

  useEffect(() => {
    const fetchStaffDetails = async () => {
      if (booking.assigned_staff_name)
        setStaffName(booking.assigned_staff_name);
      if (booking.assigned_staff_phone)
        setStaffPhone(booking.assigned_staff_phone);
    };

    fetchStaffDetails();
  }, [
    booking.assigned_staff_email,
    booking.assigned_staff_name,
    booking.assigned_staff_phone,
  ]);

  // Pull to refresh handler
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const [{ booking: freshBooking, staff }] = await Promise.all([
        getCustomerBookingDetails(booking.id),
        loadChecklist(),
      ]);
      if (freshBooking) {
        setBooking(freshBooking);
        const normStatus = String(freshBooking.work_status || "")
          .trim()
          .toUpperCase();
        const hasStaff = Boolean(
          freshBooking.assigned_staff_email ||
          freshBooking.assigned_staff_id ||
          freshBooking.assigned_staff_name ||
          staff?.name,
        );
        setIsEligibleToCancel(
          !["COMPLETED", "CANCELLED", "UNDER_REVIEW"].includes(normStatus) &&
            !hasStaff,
        );
      }
      if (staff) {
        if (staff.name) setStaffName(staff.name);
        if (staff.phone) setStaffPhone(staff.phone);
      }
    } catch (err) {
      console.error("Error refreshing booking:", err);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["top"]}
    >
      <LoadingOverlay
        visible={isFocused && isInitialLoading && !refreshing}
        message="Loading booking details..."
      />

      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1, backgroundColor: theme.background }}
        contentContainerStyle={[styles.container, bottomNavPadding]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.primary]} // Android
            tintColor={theme.primary} // iOS
            progressBackgroundColor={theme.background}
          />
        }
      >
        {/* HEADER */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.background,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={[styles.title, { color: theme.text }]}>
              {t("bookingDetails.title")}
            </Text>
            <TouchableOpacity
              onPress={() => {
                const phoneNumber = "tel:7617618567";
                Linking.canOpenURL(phoneNumber).then((supported) => {
                  if (supported) Linking.openURL(phoneNumber);
                });
              }}
              style={[styles.helpBtn, { borderColor: theme.border }]}
            >
              <Ionicons
                name="help-circle-outline"
                size={20}
                color={theme.primary}
              />
              <Text style={[styles.helpText, { color: theme.primary }]}>
                Help
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CANCELLATION WARNING BANNER */}
        {diffHours <= 6 &&
          diffHours > 0 &&
          !["CANCELLED", "COMPLETED"].includes(normalizedWorkStatus) && (
            <View style={styles.warningBanner}>
              <Ionicons name="alert-circle" size={18} color="#ef4444" />
              <Text style={styles.warningText}>
                Cancellation within 6 hours of service incurs a fee of ₹
                {serviceCancellationFee !== null
                  ? serviceCancellationFee
                  : isDeepCleaning
                    ? "299"
                    : "99"}
                .
              </Text>
            </View>
          )}

        <Text style={[styles.section, { color: theme.textLight }]}>
          {t("bookingDetails.customerDetails")}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.background, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.bold, { color: theme.text }]}>
            {booking.customer_name || "N/A"}
          </Text>
          <Text style={{ color: theme.text }}>{booking.email || "N/A"}</Text>
          <Text style={{ color: theme.text }}>
            {booking.phone_number || "N/A"}
          </Text>
        </View>

        <Text style={[styles.section, { color: theme.textLight }]}>
          {t("bookingDetails.serviceAddress")}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.background, borderColor: theme.border },
          ]}
        >
          <Text style={{ color: theme.text }}>
            {booking.full_address || "No address provided"}
          </Text>
        </View>

        {/* SERVICES */}
        <Text style={[styles.section, { color: theme.textLight }]}>
          {t("bookingDetails.services")}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.background, borderColor: theme.border },
          ]}
        >
          {services.length > 0 ? (
            services.map((s: any, index: number) => (
              <View
                key={s.id || index}
                style={[styles.serviceRow, { borderBottomColor: theme.border }]}
              >
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={[styles.bold, { color: theme.text }]}>
                    {s.title || s.service_name || "Service"}
                  </Text>
                  {booking?.id ? (
                    <Text
                      style={{
                        color: theme.textLight,
                        fontSize: 13,
                        marginTop: 3,
                        fontWeight: "500",
                      }}
                    >
                      Booking ID: #{booking.id}
                    </Text>
                  ) : null}
                  <Text style={{ color: theme.textLight, marginTop: 2 }}>
                    {s.duration || "N/A"}
                  </Text>
                </View>
                <Text
                  style={{
                    fontWeight: "700",
                    flexShrink: 0,
                    color: theme.text,
                  }}
                >
                  {String(s.price || "0").startsWith("₹")
                    ? s.price
                    : `₹${s.price || 0}`}
                </Text>
              </View>
            ))
          ) : (
            <Text style={{ color: theme.text }}>
              {t("bookingDetails.noServices")}
            </Text>
          )}
        </View>

        <Text style={[styles.section, { color: theme.textLight }]}>
          {t("bookingDetails.schedule")}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.background, borderColor: theme.border },
          ]}
        >
          <Text style={{ color: theme.text }}>
            {booking.booking_date || "N/A"} at {booking.booking_time || "N/A"}
          </Text>
        </View>

        {/* PAYMENT */}
        <Text style={[styles.section, { color: theme.textLight }]}>
          {t("bookingDetails.payment")}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.background, borderColor: theme.border },
          ]}
        >
          <View style={styles.row}>
            <Text style={[styles.bold, { color: theme.text }]}>
              {t("bookingDetails.total")}
            </Text>
            <Text style={[styles.bold, { color: theme.text }]}>
              ₹{booking.total_amount}
            </Text>
          </View>

          {booking.paid_amount !== undefined &&
            booking.paid_amount !== null && (
              <View style={[styles.row, { marginTop: 4 }]}>
                <Text style={{ color: theme.textLight }}>Paid Amount</Text>
                <Text style={{ color: theme.text, fontWeight: "600" }}>
                  ₹{booking.paid_amount}
                </Text>
              </View>
            )}

          {booking.remaining_amount !== undefined &&
            booking.remaining_amount !== null &&
            Number(booking.remaining_amount) > 0 && (
              <View style={[styles.row, { marginTop: 4 }]}>
                <Text style={{ color: theme.textLight }}>Remaining Amount</Text>
                <Text
                  style={{ color: theme.error || "#ef4444", fontWeight: "700" }}
                >
                  ₹{booking.remaining_amount}
                </Text>
              </View>
            )}

          <Text style={{ color: theme.text, marginTop: 8 }}>
            {t("bookingDetails.status")}: {booking.payment_status}
          </Text>

          {booking.remaining_amount !== undefined &&
            booking.remaining_amount !== null &&
            Number(booking.remaining_amount) > 0 &&
            booking.payment_status !== "completed" && (
              <TouchableOpacity
                style={{
                  marginTop: 16,
                  backgroundColor: theme.primary,
                  paddingVertical: 12,
                  borderRadius: 8,
                  alignItems: "center",
                }}
                onPress={handlePayRemainingAmount}
                disabled={processingPayment}
              >
                {processingPayment ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text
                    style={{ color: "#000", fontWeight: "700", fontSize: 15 }}
                  >
                    Pay Remaining ₹{booking.remaining_amount}
                  </Text>
                )}
              </TouchableOpacity>
            )}
        </View>

        {/* STAFF ASSIGNMENT - Only show for non-completed bookings */}
        {normalizedWorkStatus !== "COMPLETED" &&
          normalizedWorkStatus !== "CANCELLED" &&
          booking.payment_status !== "failed" && (
            <>
              <Text style={[styles.section, { color: theme.textLight }]}>
                {t("bookingDetails.staffAssignment")}
              </Text>
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                  },
                ]}
              >
                {!booking.assigned_staff_email ? (
                  <View
                    style={[
                      styles.pendingContainer,
                      { backgroundColor: theme.surfaceVariant },
                    ]}
                  >
                    <Text style={[styles.pendingText, { color: theme.text }]}>
                      {t("bookingDetails.staffPending")}
                    </Text>
                  </View>
                ) : (
                  <>
                    <View
                      style={[
                        styles.assignedHeader,
                        {
                          backgroundColor: isDark
                            ? "rgba(34, 197, 94, 0.2)"
                            : "#dcfce7",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.assignedLabel,
                          { color: isDark ? "#4ade80" : "#166534" },
                        ]}
                      >
                        {t("bookingDetails.staffAssigned")}
                      </Text>
                    </View>

                    {/* Staff Name & Phone */}
                    {staffName ? (
                      <Text
                        style={[styles.staffNameText, { color: theme.text }]}
                      >
                        {staffName}
                      </Text>
                    ) : null}

                    {staffPhone ? (
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          const url = `tel:${staffPhone}`;
                          Linking.canOpenURL(url).then((supported) => {
                            if (supported) {
                              Linking.openURL(url);
                            }
                          });
                        }}
                        style={[
                          styles.staffPhoneCard,
                          {
                            backgroundColor: theme.background,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.staffPhoneIcon,
                            { backgroundColor: theme.surfaceVariant },
                          ]}
                        >
                          <Text style={{ fontSize: 18 }}>📞</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.staffPhoneLabel,
                              { color: theme.textLight },
                            ]}
                          >
                            Call Staff
                          </Text>
                          <Text
                            style={[
                              styles.staffPhoneNumber,
                              { color: theme.text },
                            ]}
                          >
                            {staffPhone.replace(/^\+?91/, "")}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ) : null}

                    {/* STAFF ASSIGNMENT - Only show for non-completed bookings */}
                    <View
                      style={{
                        borderBottomWidth: 1,
                        borderBottomColor: theme.border,
                        marginBottom: 16,
                        marginTop: 4,
                      }}
                    />

                    <View style={styles.otpContainer}>
                      <View
                        style={[
                          styles.otpBox,
                          { backgroundColor: theme.surfaceVariant },
                        ]}
                      >
                        <Text
                          style={[styles.otpLabel, { color: theme.textLight }]}
                        >
                          {t("bookingDetails.startOtp")}
                        </Text>
                        <Text style={[styles.otpCode, { color: theme.text }]}>
                          {booking.startotp || "N/A"}
                        </Text>
                        <Text
                          style={[
                            styles.otpSubtext,
                            { color: theme.textLight },
                          ]}
                        >
                          {t("bookingDetails.startOtpHelp")}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.otpBox,
                          { backgroundColor: theme.surfaceVariant },
                        ]}
                      >
                        <Text
                          style={[styles.otpLabel, { color: theme.textLight }]}
                        >
                          {t("bookingDetails.endOtp")}
                        </Text>
                        <Text style={[styles.otpCode, { color: theme.text }]}>
                          {booking.endotp || "N/A"}
                        </Text>
                        <Text
                          style={[
                            styles.otpSubtext,
                            { color: theme.textLight },
                          ]}
                        >
                          {t("bookingDetails.endOtpHelp")}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.otpHint}>
                      {t("bookingDetails.otpInstruction")}
                    </Text>
                  </>
                )}
              </View>
            </>
          )}

        {/* CANCEL BUTTON - Hidden once partner is assigned */}
        {normalizedWorkStatus !== "CANCELLED" &&
        normalizedWorkStatus !== "COMPLETED" &&
        booking.payment_status !== "failed" &&
        normalizedWorkStatus !== "PAYMENT FAILED" &&
        !isStaffAssigned ? (
          <View>
            <TouchableOpacity
              style={[
                styles.cancelButton,
                !isEligibleToCancel ? styles.disabledCancelButton : null,
              ]}
              onPress={handleCancelBooking}
              disabled={cancelling || fetchingFees}
            >
              {cancelling || fetchingFees ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.cancelButtonText}>
                  {t("bookingDetails.cancelBooking")}
                </Text>
              )}
            </TouchableOpacity>
            {!isEligibleToCancel && (
              <Text
                style={[styles.expiryNote, { color: theme.error || "#ef4444" }]}
              >
                {t("bookingDetails.cancellationExpired")}
              </Text>
            )}
          </View>
        ) : null}

        {/* CANCELLED STATUS */}
        {booking.work_status === "CANCELLED" && (
          <View
            style={[
              styles.cancelButton,
              styles.disabledButton,
              booking.refund_status === "REFUNDED"
                ? styles.refundCompletedButton
                : null,
              booking.refund_status && booking.refund_status !== "REFUNDED"
                ? styles.refundPendingButton
                : null,
            ]}
          >
            <Text style={styles.cancelButtonText}>
              {booking.refund_status === "REFUNDED"
                ? t("bookingDetails.refundCompleted")
                : booking.refund_status === "PENDING"
                  ? t("bookingDetails.refundPending")
                  : booking.refund_status &&
                      booking.refund_status !== "REFUNDED"
                    ? t("bookingDetails.refundInitiated")
                    : t("bookingDetails.bookingCancelled")}
            </Text>
            {booking.refund_status && booking.refund_status !== "REFUNDED" && (
              <Text
                style={{
                  color: "#f1f5f9",
                  fontSize: 13,
                  marginTop: 6,
                  fontWeight: "500",
                }}
              >
                {t("bookingDetails.refundNote")}
              </Text>
            )}
          </View>
        )}

        {/* REVIEW SECTION (Only if Completed) */}
        {normalizedWorkStatus === "COMPLETED" && (
          <View
            style={[
              styles.reviewContainer,
              { backgroundColor: theme.background },
            ]}
          >
            <Text style={[styles.section, { color: theme.textLight }]}>
              {t("serviceDetail.reviews")}
            </Text>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                },
              ]}
            >
              {review ? (
                <View>
                  <Text
                    style={[styles.reviewLabel, { color: theme.textLight }]}
                  >
                    {t("review.yourRating")}
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 24,
                        fontWeight: "bold",
                        color: "#F4C430",
                        marginRight: 8,
                      }}
                    >
                      {review.rating} ★
                    </Text>
                    <Text style={{ color: theme.textLight }}>
                      {review.rating >= 4
                        ? "Extremely Good! 🤩"
                        : review.rating >= 3
                          ? "Good 🙂"
                          : "Could be better 😐"}
                    </Text>
                  </View>
                  {review.comment ? (
                    <Text
                      style={{
                        fontStyle: "italic",
                        color: theme.text,
                        marginBottom: 12,
                      }}
                    >
                      "{review.comment}"
                    </Text>
                  ) : null}

                  <TouchableOpacity
                    style={styles.editReviewBtn}
                    onPress={handleRateService}
                  >
                    <Text style={styles.editReviewText}>
                      {t("review.editReview")}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ alignItems: "center", padding: 10 }}>
                  <Text style={{ color: "#64748b", marginBottom: 12 }}>
                    Rate your experience with us!
                  </Text>
                  <TouchableOpacity
                    style={styles.rateButton}
                    onPress={handleRateService}
                  >
                    <Text style={styles.rateButtonText}>
                      {t("review.rateService")}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        )}

        {/* SERVICE CHECKLIST */}
        {normalizedWorkStatus !== "CANCELLED" && (
          <View
            style={{ marginBottom: 20 }}
            onLayout={(event) => {
              checklistPositionRef.current = event.nativeEvent.layout.y;
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <Text
                style={[
                  styles.section,
                  { color: theme.text, marginBottom: 0, marginTop: 0 },
                ]}
              >
                Service Checklist
              </Text>
              {normalizedWorkStatus === "UNDER_REVIEW" &&
                !checklistLoading &&
                !checklistError &&
                !isFallbackMode &&
                checklistItems.length > 0 && (
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: isDark ? "#4ade80" : "#16a34a",
                    }}
                  >
                    {checklistProgress} / {checklistItems.length} completed
                  </Text>
                )}
            </View>

            {normalizedWorkStatus !== "UNDER_REVIEW" ? (
              <View
                style={{
                  backgroundColor: theme.surfaceVariant,
                  padding: 24,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderStyle: "dashed",
                }}
              >
                <Ionicons
                  name="lock-closed"
                  size={32}
                  color={theme.textLight}
                  style={{ marginBottom: 12 }}
                />
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 16,
                    fontWeight: "700",
                    textAlign: "center",
                    marginBottom: 6,
                  }}
                >
                  Checklist Locked
                </Text>
                <Text
                  style={{
                    color: theme.textLight,
                    fontSize: 13,
                    textAlign: "center",
                    lineHeight: 20,
                  }}
                >
                  {/* Service must be completed (Start and End OTPs verified) to unlock this checklist. */}
                  Checklist will be available once the service moves to
                  UNDER_REVIEW status.
                </Text>
              </View>
            ) : checklistLoading || (!checklistFetched && !checklistError) ? (
              <View
                style={{
                  backgroundColor: theme.surfaceVariant,
                  padding: 24,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ActivityIndicator color="#F4C430" style={{ marginBottom: 10 }} />
                <Text style={{ color: theme.textLight, fontSize: 14 }}>
                  Loading checklist...
                </Text>
              </View>
            ) : checklistError ? (
              <View
                style={{
                  backgroundColor: theme.surfaceVariant,
                  padding: 20,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={28}
                  color="#ef4444"
                  style={{ marginBottom: 8 }}
                />
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 15,
                    fontWeight: "600",
                    textAlign: "center",
                    marginBottom: 6,
                  }}
                >
                  Unable to load checklist
                </Text>
                <Text
                  style={{
                    color: theme.textLight,
                    fontSize: 13,
                    textAlign: "center",
                    marginBottom: 14,
                  }}
                >
                  {checklistError}
                </Text>
                <TouchableOpacity
                  onPress={loadChecklist}
                  style={{
                    backgroundColor: "#F4C430",
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    borderRadius: 10,
                  }}
                >
                  <Text
                    style={{
                      color: "#111",
                      fontWeight: "700",
                      fontSize: 14,
                    }}
                  >
                    Retry
                  </Text>
                </TouchableOpacity>
              </View>
            ) : isFallbackMode ? (
              <>
                {[
                  {
                    key: "completed" as const,
                    label: FALLBACK_COMPLETED_OPTION,
                  },
                  {
                    key: "pending" as const,
                    label: FALLBACK_PENDING_OPTION,
                  },
                ].map((option) => {
                  const isSelected = selectedFallbackOption === option.key;
                  return (
                    <TouchableOpacity
                      key={option.key}
                      activeOpacity={0.7}
                      disabled={isChecklistSubmitted}
                      onPress={() => handleSelectFallbackOption(option.key)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginBottom: 8,
                        backgroundColor: theme.surfaceVariant,
                        padding: 12,
                        borderRadius: 8,
                        borderWidth: isSelected ? 1 : 0,
                        borderColor: isSelected
                          ? isDark
                            ? "#4ade80"
                            : "#16a34a"
                          : "transparent",
                      }}
                    >
                      <Ionicons
                        name={
                          isSelected ? "radio-button-on" : "radio-button-off"
                        }
                        size={22}
                        color={
                          isSelected
                            ? isDark
                              ? "#4ade80"
                              : "#16a34a"
                            : theme.textLight
                        }
                        style={{ marginRight: 12 }}
                      />
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 14,
                          color: theme.text,
                          fontWeight: isSelected ? "600" : "400",
                        }}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={{
                    backgroundColor: isChecklistSubmitted
                      ? "#10B981"
                      : "#F4C430",
                    paddingVertical: 14,
                    borderRadius: 12,
                    alignItems: "center",
                    marginTop: 12,
                    opacity:
                      submittingChecklist ||
                      isChecklistSubmitted ||
                      !selectedFallbackOption
                        ? 0.7
                        : 1,
                  }}
                  onPress={handleCustomerSubmit}
                  disabled={
                    submittingChecklist ||
                    isChecklistSubmitted ||
                    !selectedFallbackOption
                  }
                >
                  {submittingChecklist ? (
                    <ActivityIndicator color="#111" />
                  ) : (
                    <Text
                      style={{
                        color: isChecklistSubmitted ? "#fff" : "#111",
                        fontWeight: "700",
                        fontSize: 16,
                      }}
                    >
                      {isChecklistSubmitted ? "Submitted" : "Submit Checklist"}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                {checklistItems.map((item, index) => {
                  const taskIndex =
                    typeof item.task_index === "number"
                      ? item.task_index
                      : index;
                  const isChecked = !!checklist[taskIndex];
                  return (
                    <TouchableOpacity
                      key={`${taskIndex}-${item.task_title}`}
                      activeOpacity={0.7}
                      disabled={isChecklistSubmitted}
                      onPress={() => toggleChecklistItem(taskIndex)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginBottom: 8,
                        backgroundColor: theme.surfaceVariant,
                        padding: 12,
                        borderRadius: 8,
                      }}
                    >
                      <Ionicons
                        name={isChecked ? "checkbox" : "square-outline"}
                        size={22}
                        color={
                          isChecked
                            ? isDark
                              ? "#4ade80"
                              : "#16a34a"
                            : theme.textLight
                        }
                        style={{ marginRight: 12 }}
                      />
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 14,
                          color: isChecked ? theme.textLight : theme.text,
                          textDecorationLine: isChecked
                            ? "line-through"
                            : "none",
                          opacity: isChecked ? 0.6 : 1,
                        }}
                      >
                        {item.task_title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={{
                    backgroundColor: isChecklistSubmitted
                      ? "#10B981"
                      : "#F4C430",
                    paddingVertical: 14,
                    borderRadius: 12,
                    alignItems: "center",
                    marginTop: 12,
                    opacity:
                      submittingChecklist || isChecklistSubmitted ? 0.7 : 1,
                  }}
                  onPress={handleCustomerSubmit}
                  disabled={submittingChecklist || isChecklistSubmitted}
                >
                  {submittingChecklist ? (
                    <ActivityIndicator color="#111" />
                  ) : (
                    <Text
                      style={{
                        color: isChecklistSubmitted ? "#fff" : "#111",
                        fontWeight: "700",
                        fontSize: 16,
                      }}
                    >
                      {isChecklistSubmitted ? "Submitted" : "Submit Checklist"}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* CANCEL REASON MODAL */}
        <Modal
          visible={showCancelModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowCancelModal(false)}
          statusBarTranslucent={true}
        >
          <KeyboardAvoidingView behavior="padding" style={styles.modalOverlay}>
            <AnimatedGradientBorder
              borderRadius={20}
              borderWidth={2}
              animationSpeed={3}
              style={{ width: "100%", maxWidth: 360 }}
            >
              <View
                style={[
                  styles.modalContent,
                  {
                    width: "100%",
                    borderRadius: 20,
                    margin: 0,
                    backgroundColor: theme.background,
                  },
                ]}
              >
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {t("bookingDetails.cancelModalTitle")}
                </Text>
                <Text
                  style={[styles.modalSubtitle, { color: theme.textLight }]}
                >
                  {t("bookingDetails.cancelModalSubtitle")}
                </Text>

                {/* CANCELLATION SUMMARY */}
                {cancellationDetails && (
                  <View
                    style={[
                      styles.feeContainer,
                      {
                        backgroundColor: theme.surfaceVariant,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <View style={styles.feeRow}>
                      <Text style={[styles.feeLabel, { color: theme.text }]}>
                        Total Amount
                      </Text>
                      <Text style={[styles.feeValue, { color: theme.text }]}>
                        ₹{cancellationDetails.total_amount}
                      </Text>
                    </View>
                    {cancellationDetails.paid_amount !== undefined &&
                      cancellationDetails.paid_amount !==
                        cancellationDetails.total_amount && (
                        <View style={styles.feeRow}>
                          <Text
                            style={[styles.feeLabel, { color: theme.text }]}
                          >
                            Paid Amount
                          </Text>
                          <Text
                            style={[styles.feeValue, { color: theme.text }]}
                          >
                            ₹{cancellationDetails.paid_amount}
                          </Text>
                        </View>
                      )}
                    <View style={styles.feeRow}>
                      <Text style={[styles.feeLabel, { color: theme.text }]}>
                        Cancellation Charge
                      </Text>
                      <Text
                        style={[
                          styles.feeValue,
                          {
                            color:
                              cancellationDetails.fee > 0
                                ? "#ef4444"
                                : "#22c55e",
                          },
                        ]}
                      >
                        {cancellationDetails.fee > 0
                          ? `- ₹${cancellationDetails.fee}`
                          : "Free"}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.feeRow,
                        styles.feeTotalRow,
                        { borderTopColor: theme.border },
                      ]}
                    >
                      <Text
                        style={[styles.feeLabelTotal, { color: theme.text }]}
                      >
                        Final Refund
                      </Text>
                      <Text
                        style={[styles.feeValueTotal, { color: theme.primary }]}
                      >
                        ₹{cancellationDetails.refund_amount}
                      </Text>
                    </View>
                    {cancellationDetails.fee > 0 && (
                      <Text style={styles.feeNote}>
                        * Fee applied as cancellation is within 6 hours of
                        service.
                      </Text>
                    )}
                  </View>
                )}

                <TextInput
                  style={[
                    styles.reasonInput,
                    {
                      backgroundColor: theme.surfaceVariant,
                      color: theme.text,
                      borderColor: theme.border,
                    },
                  ]}
                  placeholderTextColor={theme.textLight}
                  placeholder={t("bookingDetails.cancelReasonPlaceholder")}
                  value={cancelReason}
                  onChangeText={setCancelReason}
                  multiline
                  textAlignVertical="top"
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalBtn, styles.modalCancelBtn]}
                    onPress={() => setShowCancelModal(false)}
                    disabled={cancelling}
                  >
                    <Text style={styles.modalCancelText}>
                      {t("bookingDetails.dontCancel")}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalBtn, styles.modalConfirmBtn]}
                    onPress={confirmCancellation}
                    disabled={cancelling}
                  >
                    {cancelling ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.modalConfirmText}>
                        {t("bookingDetails.confirmCancel")}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </AnimatedGradientBorder>
          </KeyboardAvoidingView>
        </Modal>

        {/* REVIEW MODAL */}
        <ReviewModal
          visible={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          onSubmit={handleSubmitReview}
          initialRating={review?.rating}
          initialComment={review?.comment}
          isSubmitting={submittingReview}
        />
      </ScrollView>

      {/* Service Checklist Reminder */}
      <Modal
        visible={showChecklistReminder}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.60)",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: 360,
              backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
              borderRadius: 24,
              padding: 26,
              alignItems: "center",
              elevation: 12,
            }}
          >
            {/* Checklist Icon */}
            <View
              style={{
                width: 84,
                height: 84,
                borderRadius: 42,
                backgroundColor: isDark ? "rgba(244,196,48,0.15)" : "#FFF5D6",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 20,
              }}
            >
              <Ionicons
                name="clipboard-outline"
                size={42}
                color={isDark ? "#F4C430" : "#B88A00"}
              />
            </View>

            {/* Title */}
            <Text
              style={{
                fontSize: 22,
                fontWeight: "800",
                textAlign: "center",
                color: theme.text,
                marginBottom: 12,
              }}
            >
              Your Service is Ready for Review!
            </Text>

            {/* Message */}
            <Text
              style={{
                fontSize: 15,
                lineHeight: 23,
                textAlign: "center",
                color: theme.textLight,
                marginBottom: 24,
              }}
            >
              Please complete the service checklist to confirm your experience.
            </Text>

            {/* Two-second progress bar */}
            <View
              style={{
                width: "100%",
                height: 5,
                borderRadius: 5,
                backgroundColor: isDark ? "#334155" : "#E5E7EB",
                overflow: "hidden",
              }}
            >
              <Animated.View
                style={{
                  height: "100%",
                  borderRadius: 5,
                  backgroundColor: "#F4C430",
                  width: reminderProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0%", "100%"],
                  }),
                }}
              />
            </View>

            <Text
              style={{
                fontSize: 12,
                color: theme.textLight,
                marginTop: 10,
              }}
            >
              Closing automatically in 2 seconds
            </Text>
          </View>
        </View>
      </Modal>

      <ChecklistSuccessModal
        visible={showChecklistSuccessModal}
        onClose={() => {
          setShowChecklistSuccessModal(false);

          navigation.reset({
            index: 0,
            routes: [
              {
                name: "HomeDrawer",
                params: {
                  screen: "AuthenticatedScreens",
                  params: {
                    screen: "MainTabs",
                    params: {
                      screen: "HomeTab",
                    },
                  },
                },
              },
            ],
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 20 },
  title: { fontSize: 26, fontWeight: "800" },

  section: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 20,
    marginBottom: 8,
  },

  warningBanner: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
    alignItems: "center",
  },
  warningText: {
    color: "#991b1b",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },

  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
  },

  serviceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  bold: { fontWeight: "700" },

  // Staff Assignment Styles
  pendingContainer: {
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  pendingText: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "600",
  },
  assignedHeader: {
    marginBottom: 12,
  },
  assignedLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#16a34a",
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  otpBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  otpLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#92400e",
    marginBottom: 6,
  },
  otpCode: {
    fontSize: 24,
    fontWeight: "800",
    color: "#78350f",
    letterSpacing: 2,
  },
  otpSubtext: {
    fontSize: 11,
    fontWeight: "600",
    color: "#92400e",
    marginTop: 6,
    textAlign: "center",
  },
  otpHint: {
    fontSize: 12,
    color: "#6b7280",
    fontStyle: "italic",
    marginTop: 8,
  },
  cancelButton: {
    marginTop: 30,
    backgroundColor: "#EF4444",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#EF4444",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  disabledCancelButton: {
    backgroundColor: "#94a3b8",
    shadowColor: "transparent",
    elevation: 0,
  },
  expiryNote: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600",
    marginTop: -10,
    marginBottom: 20,
  },
  helpBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
  helpText: {
    fontSize: 14,
    fontWeight: "700",
  },
  disabledButton: {
    backgroundColor: "#94a3b8", // Gray for cancelled
    shadowColor: "#94a3b8",
    elevation: 0,
  },
  refundPendingButton: {
    backgroundColor: "#F4C430", // Orange for pending refund
    shadowColor: "#F4C430",
    elevation: 4,
  },
  refundCompletedButton: {
    backgroundColor: "#10B981", // Green for refund completed
    shadowColor: "#10B981",
    elevation: 4,
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  /* MODAL STYLES */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1e293b",
    textAlign: "center",
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    marginBottom: 20,
  },
  reasonInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    height: 100,
    fontSize: 15,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelBtn: {
    borderWidth: 1,
  },
  modalConfirmBtn: {
    backgroundColor: "#EF4444",
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#64748b",
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
  },
  reviewContainer: {
    marginBottom: 20,
  },
  reviewLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
    marginBottom: 4,
  },
  rateButton: {
    backgroundColor: "#F4C430",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  rateButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  editReviewBtn: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#F4C430",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  editReviewText: {
    color: "#F4C430",
    fontWeight: "600",
    fontSize: 14,
  },
  staffNameText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
  },
  staffPhoneCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0fdf4",
    borderRadius: 12,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  staffPhoneIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#16a34a",
    alignItems: "center",
    justifyContent: "center",
  },
  staffPhoneLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#16a34a",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  staffPhoneNumber: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  feeContainer: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  feeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  feeTotalRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  feeLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  feeValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  feeLabelTotal: {
    fontSize: 16,
    fontWeight: "700",
  },
  feeValueTotal: {
    fontSize: 16,
    fontWeight: "800",
  },
  feeNote: {
    fontSize: 11,
    color: "#ef4444",
    fontStyle: "italic",
    marginTop: 8,
    textAlign: "center",
  },
});
