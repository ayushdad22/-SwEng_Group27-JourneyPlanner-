"use client";

import { useRouter } from "expo-router";
import React from "react";
import { useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import hash from "object-hash";

export interface HistoryItem {
  id: number;
  title: string;
  title_short: string;
  timeRange: string;
  duration: string;
}

interface HistoryProps {
  items: HistoryItem[];
}

const HistoryItemComponent = ({
  item,
  index,
  itemsLength,
}: { item: HistoryItem; index: number; itemsLength: number }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [opacity] = useState(new Animated.Value(0));

  const router = useRouter();

  const hoverHandlers = Platform.OS === "web"
    ? {
      onMouseEnter: () => {
        setIsHovered(true);
        Animated.timing(opacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: false,
        }).start();
      },
      onMouseLeave: () => {
        setIsHovered(false);
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: false,
        }).start();
      },
    }
    : {};

  const switchToTimetable = () =>
    router.push({
      pathname: "/timetable",
      params: { route: item.title_short },
    });

  return (
    <View key={`${item.id}-${hash(item)}`} style={styles.itemContainer}>
      {Platform.OS === "web" && (
        <Animated.View
          style={[
            styles.hoverBackground,
            {
              opacity: opacity,
            },
          ]}
        />
      )}
      <TouchableOpacity
        style={styles.historyItem}
        onPress={switchToTimetable}
        activeOpacity={0.7}
        {...hoverHandlers}
      >
        <View>
          <Text style={styles.historyTitle}>{item.title}</Text>
          <Text style={styles.historyTimeRange}>{item.timeRange}</Text>
        </View>
        <Text style={styles.historyDuration}>{item.duration}</Text>
      </TouchableOpacity>
      {index !== itemsLength - 1 && <View style={styles.historySeparator} />}
    </View>
  );
};

const History: React.FC<HistoryProps> = ({ items }) => (
  <View style={styles.historyWrapper}>
    <Text style={styles.historyHeader}>History</Text>
    {items.map((item, index) => (
      <HistoryItemComponent
        key={`${item.id}-${hash(item)}`}
        item={item}
        index={index}
        itemsLength={items.length}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  historyWrapper: { flex: 1 },
  historyHeader: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  itemContainer: {
    position: "relative",
  },
  hoverBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
    zIndex: 1,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    zIndex: 2,
    ...(Platform.OS === "web"
      ? {
        cursor: "pointer",
      }
      : {}),
  },
  historyTitle: { fontSize: 14, fontWeight: "600" },
  historyTimeRange: { fontSize: 12, color: "gray" },
  historyDuration: { fontSize: 20, fontWeight: "bold" },
  historySeparator: {
    borderTopWidth: 1,
    borderColor: "#ddd",
    marginVertical: 4,
  },
});

export default History;
