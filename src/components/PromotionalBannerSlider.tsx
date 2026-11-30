// import React, { useState, useRef, useEffect } from "react";
// import { View, FlatList, Dimensions, StyleSheet, Animated, Pressable } from "react-native";
// import { Image } from "expo-image";

// const { width } = Dimensions.get("window");

// export interface PromotionalBanner {
//   offer_percentage?: number;
//   service_scope?: string;
//   customer_type?: string;
//   pincode_scope?: string;
//   id: string;
//   image_url: string;
//   is_active: boolean;
//   display_order: number;
//   start_date?: string | null;
//   end_date?: string | null;
// }

// interface PromotionalBannerSliderProps {
//   onBannerPress?: (banner: PromotionalBanner) => void;
//   banners: PromotionalBanner[];
//   theme: any;
// }

// export default function PromotionalBannerSlider({ banners, theme, onBannerPress }: PromotionalBannerSliderProps) {
//   const [currentIndex, setCurrentIndex] = useState(0);
//   const scrollX = useRef(new Animated.Value(0)).current;

//   // Standardized 2.48:1 aspect ratio matches uploaded wide promotional banners (e.g. 1600x640, 1637x656).
//   // Guarantees that promotional banners fit 100% edge-to-edge without left/right text or graphics being cut off.
//   const BANNER_ASPECT_RATIO = 2.48;

//   const handleOnScroll = Animated.event(
//     [{ nativeEvent: { contentOffset: { x: scrollX } } }],
//     {
//       useNativeDriver: false,
//     }
//   );

//   const handleOnViewableItemsChanged = useRef(({ viewableItems }: any) => {
//     if (viewableItems && viewableItems.length > 0) {
//       setCurrentIndex(viewableItems[0].index);
//     }
//   }).current;

//   const viewabilityConfig = useRef({
//     itemVisiblePercentThreshold: 50,
//   }).current;

//   const paddingHorizontal = 16;
//   const itemWidth = width - paddingHorizontal * 2;
//   const bannerHeight = Math.round(itemWidth / BANNER_ASPECT_RATIO);

//   if (!banners || banners.length === 0) {
//     return null;
//   }

//   return (
//     <View style={styles.container}>
//       <Animated.FlatList
//         data={banners}
//         horizontal
//         pagingEnabled
//         snapToAlignment="center"
//         showsHorizontalScrollIndicator={false}
//         bounces={false}
//         onScroll={handleOnScroll}
//         onViewableItemsChanged={handleOnViewableItemsChanged}
//         viewabilityConfig={viewabilityConfig}
//         keyExtractor={(item, index) => item.id + index.toString()}
//         removeClippedSubviews={false}
//         renderItem={({ item }) => {
//           return (
//             <View style={{ width, paddingHorizontal, alignItems: 'center', justifyContent: 'center' }}>
//               <View
//                 style={{
//                   width: itemWidth,
//                   height: bannerHeight,
//                   borderRadius: 14,
//                   overflow: 'hidden',
//                   backgroundColor: theme.surfaceVariant || "#f1f5f9",
//                   shadowColor: "#000",
//                   shadowOffset: { width: 0, height: 2 },
//                   shadowOpacity: 0.08,
//                   shadowRadius: 6,
//                   elevation: 2,
//                 }}
//               >
//                 <Pressable
//                   onPress={() => {
//                     console.log("[PROMO] Banner pressed", item.id);
//                     onBannerPress && onBannerPress(item);
//                   }}
//                   style={{ flex: 1 }}
//                 >
//                   <Image
//                     source={{ uri: item.image_url }}
//                     style={{ width: '100%', height: '100%' }}
//                     contentFit="cover"
//                     transition={300}
//                     placeholder={{ blurhash: "L6PZfSi_.AyE_3t7t7R**0o#DgR4" }}
//                     cachePolicy="memory-disk"
//                   />
//                 </Pressable>
//               </View>
//             </View>
//           );
//         }}
//       />

//       {/* Pagination Dots */}
//       {banners.length > 1 && (
//         <View style={styles.paginationContainer}>
//           {banners.map((_, idx) => {
//             const inputRange = [
//               (idx - 1) * width,
//               idx * width,
//               (idx + 1) * width,
//             ];

//             const dotWidth = scrollX.interpolate({
//               inputRange,
//               outputRange: [6, 16, 6],
//               extrapolate: "clamp",
//             });

//             const opacity = scrollX.interpolate({
//               inputRange,
//               outputRange: [0.3, 1, 0.3],
//               extrapolate: "clamp",
//             });

//             return (
//               <Animated.View
//                 key={idx.toString()}
//                 style={[
//                   styles.dot,
//                   { width: dotWidth, opacity, backgroundColor: theme.text },
//                 ]}
//               />
//             );
//           })}
//         </View>
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     marginTop: 12,
//     marginBottom: 14,
//   },
//   paginationContainer: {
//     flexDirection: "row",
//     justifyContent: "center",
//     alignItems: "center",
//     marginTop: 8,
//   },
//   dot: {
//     height: 5,
//     borderRadius: 2.5,
//     marginHorizontal: 3,
//   },
// });








import { Image } from "expo-image";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

export interface PromotionalBanner {
  id: string;
  image_url: string;
  is_active: boolean;
  display_order: number;

  start_date?: string | null;
  end_date?: string | null;

  offer_percentage?: number;
  service_scope?: string;
  customer_type?: string;
  pincode_scope?: string;

  // Third-party banner fields
  banner_category?: string | null;
  redirect_url?: string | null;
}

interface PromotionalBannerSliderProps {
  onBannerPress?: (banner: PromotionalBanner) => void;
  banners: PromotionalBanner[];
  theme: any;
}

export default function PromotionalBannerSlider({
  banners,
  theme,
  onBannerPress,
}: PromotionalBannerSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;

  // We measure the first image's aspect ratio and apply it to ALL banners
  // to ensure a perfectly consistent container height and prevent jumping.
  const [globalRatio, setGlobalRatio] = useState<number | null>(null);

  const handleOnScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    {
      useNativeDriver: false,
    },
  );

  const handleOnViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems && viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const paddingHorizontal = 16;
  const itemWidth = width - paddingHorizontal * 2;
  const activeRatio = globalRatio || 21 / 9;

  if (!banners || banners.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Animated.FlatList
        data={banners}
        horizontal
        pagingEnabled
        snapToAlignment="center"
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={handleOnScroll}
        onViewableItemsChanged={handleOnViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        keyExtractor={(item, index) => item.id + index.toString()}
        removeClippedSubviews={false}
        renderItem={({ item, index }) => {
          return (
            <View
              style={{
                width,
                paddingHorizontal,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: itemWidth,
                  height: itemWidth / activeRatio,
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <Pressable
                  onPress={() => {
                    console.log("[PROMO] Banner pressed");
                    console.log("[PROMO] Banner ID:", item.id);
                    console.log(
                      "[PROMO] Offer percentage:",
                      item.offer_percentage,
                    );
                    onBannerPress && onBannerPress(item);
                  }}
                  style={{ flex: 1 }}
                >
                  <Image
                    source={{ uri: item.image_url }}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="cover"
                    transition={300}
                    onLoad={(e) => {
                      // Only use the first banner's ratio to dictate the entire slider's height
                      if (index === 0 && !globalRatio) {
                        const imgWidth = e.source.width;
                        const imgHeight = e.source.height;
                        if (imgWidth && imgHeight) {
                          setGlobalRatio(imgWidth / imgHeight);
                        }
                      }
                    }}
                  />
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      {/* Pagination Dots */}
      {banners.length > 1 && (
        <View style={styles.paginationContainer}>
          {banners.map((_, idx) => {
            const inputRange = [
              (idx - 1) * width,
              idx * width,
              (idx + 1) * width,
            ];

            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [6, 16, 6],
              extrapolate: "clamp",
            });

            const opacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: "clamp",
            });

            return (
              <Animated.View
                key={idx.toString()}
                style={[
                  styles.dot,
                  { width: dotWidth, opacity, backgroundColor: theme.text },
                ]}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginBottom: 24,
  },
  paginationContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
  },
  dot: {
    height: 6,
    borderRadius: 3,
    marginHorizontal: 4,
  },
});
