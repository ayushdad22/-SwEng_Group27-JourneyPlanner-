import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Platform,
  Pressable,
  Animated,
  PanResponder,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { FontAwesome } from '@expo/vector-icons';
import Map from './Map';
import GoogleMapSearch from './GoogleMapSearch';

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
          style={({ pressed }) => [
            styles.historyItem,
            pressed && styles.historyItemPressed,
          ]}
        >
          <View>
            <Text style={styles.historyTitle}>{item.title}</Text>
            <Text style={styles.historyTimeRange}>{item.timeRange}</Text>
          </View>
          <Text style={styles.historyDuration}>{item.duration}</Text>
        </Pressable>
        {index !== items.length - 1 && <View style={styles.historySeparator} />}
      </View>
    ))}
  </View>
);

const historyItems: HistoryItem[] = [
  { id: 1, title: 'Bus 25B', timeRange: '14:10 - 14:42', duration: '32 min' },
  { id: 2, title: 'Bus 16', timeRange: '12:30 - 13:02', duration: '32 min' },
  { id: 3, title: 'Train DART', timeRange: '13:05 - 13:35', duration: '30 min' },
  { id: 4, title: 'Luas Red', timeRange: '11:15 - 11:45', duration: '30 min' },
];

const MapScreen: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;

  // Mobile-specific logic
  const initialPanelHeight = 250;
  const panelHeight = React.useRef(new Animated.Value(initialPanelHeight)).current;

  const panResponder = React.useRef(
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
            toValue: height * 0.9,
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

  if (isDesktop) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.mapContainer}>
          <Map />
        </View>
        <View style={styles.desktopOverlay} pointerEvents="none">
          <View style={styles.desktopSearch} pointerEvents="auto">
            <GoogleMapSearch />
          </View>
          <View style={styles.desktopHistory} pointerEvents="auto">
            <History items={historyItems} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.mapContainer}>
        <Map />
      </View>
      <View style={styles.overlayContainer} pointerEvents="none">
        <View style={styles.searchContainer} pointerEvents="auto">
          <GoogleMapSearch />
        </View>
        <Animated.View
          style={[styles.historyPanel, { height: panelHeight }]}
          pointerEvents="auto"
          {...panResponder.panHandlers}
        >
          <View style={styles.dragHandle} />
          <History items={historyItems} />
        </Animated.View>
      </View>
    </SafeAreaView>
  );
};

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
    position: 'absolute',
    top: 30,
    left: 20,
    right: 20,
  },
  historyPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#ddd',
  },
  desktopOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  desktopSearch: {
    position: 'absolute',
    top: 30,
    left: 20,
    width: '35%',
  },
  desktopHistory: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 250,
    backgroundColor: 'white',
    padding: 20,
  },
  historyWrapper: {
    flex: 1,
  },
  historyHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  historyItemPressed: {
    backgroundColor: '#f0f0f0',
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  historyTimeRange: {
    fontSize: 12,
    color: 'gray',
  },
  historyDuration: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  historySeparator: {
    borderTopWidth: 1,
    borderColor: '#ddd',
    marginVertical: 4,
  },
  dragHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#ccc',
    alignSelf: 'center',
    marginBottom: 10,
  },
});

export default MapScreen;