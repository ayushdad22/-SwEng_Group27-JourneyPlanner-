import React, { useRef } from "react";
import {
  View,
  SafeAreaView,
  Text,
  TextInput,
  StyleSheet,
  useWindowDimensions,
  Pressable,
  Platform,
  Animated,
  PanResponder,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { FontAwesome } from "@expo/vector-icons";
import Map from "./Map";

export interface HistoryItem {
  id: number;
  title: string;
  timeRange: string;
  duration: string;
}

interface HistoryProps {
  items: HistoryItem[];
}

const History: React.FC<HistoryProps> = ({ items }) => (
  <View style={styles.historyWrapper}>
    <Text style={styles.historyHeader}>History</Text>
    {items.map((item, index) => (
      <View key={item.id}>
        <Pressable
          style={({ hovered }) => [
            styles.historyItem,
            hovered && styles.historyItemHovered,
          ]}
        >
          <View>
            <Text style={styles.historyTitle}>{item.title}</Text>
            <Text style={styles.historyTimeRange}>{item.timeRange}</Text>
          </View>
          <Text style={styles.historyDuration}>{item.duration}</Text>
        </Pressable>
        {index !== items.length - 1 && (
          <View style={styles.historySeparator} />
        )}
      </View>
    ))}
  </View>
);

const historyItems: HistoryItem[] = [
  { id: 1, title: "Bus 25B", timeRange: "14:10 - 14:42", duration: "32 min" },
  { id: 2, title: "Bus 16", timeRange: "12:30 - 13:02", duration: "32 min" },
  { id: 3, title: "Train DART", timeRange: "13:05 - 13:35", duration: "30 min" },
  { id: 4, title: "Luas Red", timeRange: "11:15 - 11:45", duration: "30 min" },
];

const MapScreen: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;

  if (isDesktop) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.mapContainer}>
          <Map />
        </View>

        <View style={styles.desktopOverlay} pointerEvents="none">
          <View style={styles.desktopSearch} pointerEvents="auto">
            <View style={styles.desktopSearchBox}>
              <FontAwesome
                name="search"
                size={20}
                color="black"
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search"
                placeholderTextColor="gray"
              />
            </View>
          </View>

          <View style={styles.desktopHistory} pointerEvents="auto">
            <History items={historyItems} />
          </View>
        </View>
      </SafeAreaView>
    );
  } else {
   
    const initialPanelHeight = 250;
    const panelHeight = useRef(new Animated.Value(initialPanelHeight)).current;

    const panResponder = useRef(
      PanResponder.create({
       
        onMoveShouldSetPanResponder: (evt, gestureState) =>
          Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
        onPanResponderMove: (evt, gestureState) => {
         
          let newHeight = initialPanelHeight - gestureState.dy;
          if (newHeight > height) newHeight = height;
          if (newHeight < initialPanelHeight) newHeight = initialPanelHeight;
          panelHeight.setValue(newHeight);
        },
        onPanResponderRelease: (evt, gestureState) => {
          let newHeight = initialPanelHeight - gestureState.dy;
  
          if (newHeight > height * 0.5) {
            Animated.spring(panelHeight, {
              toValue: height* 0.9,
              useNativeDriver: false,
            }).start();
          } else {
            Animated.spring(panelHeight, {
              toValue: initialPanelHeight,
              useNativeDriver: false,
            }).start();
          }
        },
      })
    ).current;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.mapContainer}>
          <Map />
        </View>
        <View style={styles.overlayContainer} pointerEvents="none">
          <View style={styles.searchContainer} pointerEvents="auto">
            <FontAwesome
              name="search"
              size={20}
              color="black"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search"
              placeholderTextColor="gray"
            />
          </View>
          <Animated.View
            style={[styles.historyPanel, { height: panelHeight }]}
            pointerEvents="auto"
            {...panResponder.panHandlers}
          >
            {/* Drag handle */}
            <View style={styles.dragHandle} />
            <History items={historyItems} />
          </Animated.View>
        </View>
      </SafeAreaView>
    );
  }
};

export default MapScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  searchContainer: {
    position: "absolute",
    top: 30,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingVertical: 12,
    paddingLeft: 50,
    paddingRight: 24,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#ccc",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  searchIcon: {
    position: "absolute",
    left: 16,
  },
  searchInput: {
    flex: 1,
    color: "black",
    ...(Platform.OS === "web"
      ? ({ outlineWidth: 0, outlineColor: "transparent" } as any)
      : {}),
  },
  historyPanel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    padding: 16,
    borderTopWidth: 1,
    borderColor: "#ddd",
  },
  desktopOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  desktopSearch: {
    position: "absolute",
    top: 30,
    left: 20,
    width: "35%",
  },
  desktopSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingVertical: 12,
    paddingLeft: 50,
    paddingRight: 24,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#ccc",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  desktopHistory: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 250,
    backgroundColor: "white",
    padding: 20,
  },
  historyWrapper: {
    flex: 1,
  },
  historyHeader: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  historyItemHovered: {
    backgroundColor: "#f0f0f0",
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  historyTimeRange: {
    fontSize: 12,
    color: "gray",
  },
  historyDuration: {
    fontSize: 20,
    fontWeight: "bold",
  },
  historySeparator: {
    borderTopWidth: 1,
    borderColor: "#ddd",
    marginVertical: 4,
  },

  dragHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#ccc",
    alignSelf: "center",
    marginBottom: 10,
  },
});
