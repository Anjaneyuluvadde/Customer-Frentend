import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";

import type { FlashHelpLocationStatus } from "../types/service";

interface FlashHelpComingSoonBoardProps {
  status: FlashHelpLocationStatus;
  message?: string;
  onRetryLocation: () => void;
  onOpenLocationSettings: () => void;
}

export default function FlashHelpComingSoonBoard({
  status,
  message = "Flash Help services are not yet available in your area. We're coming soon!",
  onRetryLocation,
  onOpenLocationSettings,
}: FlashHelpComingSoonBoardProps) {
  if (status === "available" || status === "idle" || status === "checking") {
    return null;
  }

  if (status === "permission_denied") {
    return (
      <View style={styles.statusBannerWrap}>
        <View style={styles.statusBannerCard}>
          <View style={styles.statusIconWrap}>
            <Ionicons name="location-outline" size={16} color="#FFC928" />
          </View>
          <View style={styles.statusTextWrap}>
            <Text style={styles.statusTitle}>Location Permission Required</Text>
            <Text style={styles.statusSubtitle}>
              Enable location access to check Flash Help availability in your
              area.
            </Text>
          </View>
          <Pressable
            onPress={onOpenLocationSettings}
            style={({ pressed }) => [
              styles.statusBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.statusBtnText}>Enable</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (status === "gps_error" || status === "api_error") {
    const isGps = status === "gps_error";
    return (
      <View style={styles.statusBannerWrap}>
        <View style={styles.statusBannerCard}>
          <View style={styles.statusIconWrap}>
            <Ionicons
              name={isGps ? "navigate-outline" : "cloud-offline-outline"}
              size={16}
              color="#FFC928"
            />
          </View>
          <View style={styles.statusTextWrap}>
            <Text style={styles.statusTitle}>
              {isGps
                ? "Unable to Fetch GPS Location"
                : "Availability Check Failed"}
            </Text>
            <Text style={styles.statusSubtitle}>
              {isGps
                ? "Tap retry to detect your coordinates for Flash Help."
                : "Could not reach server. Please check connection and retry."}
            </Text>
          </View>
          <Pressable
            onPress={onRetryLocation}
            style={({ pressed }) => [
              styles.statusBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.statusBtnText}>Retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // status === "unavailable" -> Library-style Hanging Notice Board suspended from Header
  return (
    <View
      style={styles.boardWrapper}
      accessibilityLabel="Coming soon to your location"
    >
      {/* Hanging Strings / Threads attached directly below the Header */}
      <View style={styles.stringsContainer} pointerEvents="none">
        <Svg width={210} height={18} viewBox="0 0 210 18">
          {/* Header Anchor Pins */}
          <Circle cx="24" cy="2" r="2.5" fill="#111827" />
          <Circle cx="186" cy="2" r="2.5" fill="#111827" />
          {/* Left & Right Hanging Strings */}
          <Line
            x1="24"
            y1="2"
            x2="16"
            y2="18"
            stroke="#1F2937"
            strokeWidth="1.8"
          />
          <Line
            x1="186"
            y1="2"
            x2="194"
            y2="18"
            stroke="#1F2937"
            strokeWidth="1.8"
          />
        </Svg>
      </View>

      {/* Suspended Notice Board Plaque */}
      <View style={styles.boardShadowFrame}>
        <View style={styles.boardPlaque}>
          {/* Top Eyelets / Grommets */}
          <View style={styles.eyeletsRow} pointerEvents="none">
            <View style={styles.eyeletsInner}>
              <View style={styles.eyeletRing}>
                <View style={styles.eyeletHole} />
              </View>
              <View style={styles.eyeletRing}>
                <View style={styles.eyeletHole} />
              </View>
            </View>
          </View>

          {/* Compact Yellow Accent Header Strip */}
          <View style={styles.boardHeaderBadge}>
            <Ionicons name="flash" size={11} color="#111827" />
            <Text style={styles.boardHeadlinePrimary}>COMING SOON</Text>
          </View>
          <Text style={styles.boardHeadlineSecondary}>TO YOUR LOCATION</Text>

          {/* Notice Body Text */}
          <Text style={styles.boardMessage}>{message}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  boardWrapper: {
    alignItems: "center",
    marginTop: 0,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  stringsContainer: {
    height: 16,
    alignItems: "center",
    justifyContent: "flex-start",
    zIndex: 2,
  },
  boardShadowFrame: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
    backgroundColor: "#111827",
  },
  boardPlaque: {
    backgroundColor: "#111827",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#FFC928",
    paddingTop: 8,
    paddingBottom: 9,
    paddingHorizontal: 14,
    alignItems: "center",
    position: "relative",
  },
  eyeletsRow: {
    position: "absolute",
    top: 4,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  eyeletsInner: {
    width: 192,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  eyeletRing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFC928",
    alignItems: "center",
    justifyContent: "center",
  },
  eyeletHole: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "#111827",
  },
  boardHeaderBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFC928",
    paddingHorizontal: 10,
    paddingVertical: 2.5,
    borderRadius: 999,
    gap: 4,
    marginBottom: 4,
  },
  boardHeadlinePrimary: {
    fontSize: 10.5,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: 0.9,
  },
  boardHeadlineSecondary: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFC928",
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  boardMessage: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#F9FAFB",
    textAlign: "center",
    lineHeight: 15.5,
  },
  statusBannerWrap: {
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 6,
  },
  statusBannerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111827",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FFC928",
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  statusIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 201, 40, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusTextWrap: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFC928",
  },
  statusSubtitle: {
    fontSize: 11,
    color: "#E5E7EB",
    marginTop: 1,
    lineHeight: 14.5,
  },
  statusBtn: {
    backgroundColor: "#FFC928",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBtnText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#111827",
  },
});
