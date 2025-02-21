// components/History.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";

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
        <View style={styles.historyItem}>
          <View>
            <Text style={styles.historyTitle}>{item.title}</Text>
            <Text style={styles.historyTimeRange}>{item.timeRange}</Text>
          </View>
          <Text style={styles.historyDuration}>{item.duration}</Text>
        </View>
        {index !== items.length - 1 && <View style={styles.historySeparator} />}
      </View>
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
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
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
