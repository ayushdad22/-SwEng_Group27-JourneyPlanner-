import React, { useEffect } from "react";
import { View, ViewStyle, Image, Dimensions, StyleSheet } from "react-native";
import Animated, { Easing, useSharedValue, useAnimatedStyle, withRepeat, withTiming } from "react-native-reanimated";

// Get screen dimensions
const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

interface SpinningGlobeProps {
  width: number;
  height: number;
}

const SpinningGlobe: React.FC<SpinningGlobeProps> = ({ width, height }) => {
  const isMobile = screenWidth < 768; // Detect mobile screen size
  if (isMobile) {
    return null; // Do not render the animation on mobile
  }

  const rotate = useSharedValue(180);
  const risePosition = useSharedValue(600);
  const busPosition = useSharedValue(600);
  const fallPosition = useSharedValue(-600);

  useEffect(() => {
    rotate.value = withRepeat(
      withTiming(360 + 180, { duration: 4000, easing: Easing.linear }),
      -1
    );

    risePosition.value = withTiming(0, { duration: 2000, easing: Easing.bounce });
    busPosition.value = withTiming(0, { duration: 2500, easing: Easing.bounce });
    fallPosition.value = withTiming(-100, { duration: 2000, easing: Easing.bounce });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  const animatedLogoStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: fallPosition.value }],
  }));

  const risingStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: risePosition.value }],
  }));

  const busRisingStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: busPosition.value }],
  }));

  const animationWrapperStyle: ViewStyle = {
    position: "absolute",
    top: "65%",
    left: "50%", // Centering horizontally
    width: 500,
    height: 600,
    transform: [
      { translateX: -250 }, // Center horizontally (half of width)
      { translateY: -200 }, // Center vertically (half of height)
    ],
  };

  return (
    <View style={[styles.animationWrapper, animationWrapperStyle]}>
      <Animated.View style={[styles.globe, animatedStyle, risingStyle]}>
        <Image
          source={require("@/assets/images/Globe.png")}
          style={styles.globeImage}
        />
        <Image
          source={require("@/assets/images/Bus.png")}
          style={[styles.bus, busRisingStyle]}
        />
      </Animated.View>
      {/* Falling Logo */}
      <Animated.View style={[styles.fallingImageWrapper, animatedLogoStyle]}>
        <Image
          source={require("@/assets/images/LOGONB.png")}
          style={styles.fallingImage}
        />
      </Animated.View>

      <Animated.Image
        source={require("@/assets/images/Globe.png")}
        style={[styles.globe2, risingStyle]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  animationWrapper: {
    position: "absolute",
    top: "30%",
    left: "34%",
    transform: [{ translateY: 60 }],
    width: 300,
    height: 400,
    zIndex: 100,
  },
  globe: {
    width: 500,
    height: 500,
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
  },
  globeImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },
  globe2: {
    width: 500,
    height: 500,
    position: "absolute",
    top: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  bus: {
    width: 200,
    height: 200,
    position: "absolute",
    top: 20,
    left: "41%",
    transform: [{ translateX: -50 }],
  },
  fallingImageWrapper: {
    position: "absolute",
    top: "0%",
    left: "10%",
    zIndex: 10,
  },
  fallingImage: {
    width: 400,
    height: 200,
    resizeMode: "contain",
  },
});

export default SpinningGlobe;
