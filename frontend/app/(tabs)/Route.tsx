// Route.tsx
import React, { useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  SafeAreaView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  GoogleMap,
  LoadScript,
  Marker,
  Polyline,
} from "@react-google-maps/api";
import GooglePlacesInput from "./GoogleMapSearch"; // External search input component
import History, { HistoryItem } from "./History"; // History panel component

// Coordinates for Trinity College Dublin.
const trinityCollege = { lat: 53.343793, lng: -6.254572 };
// Default center for the map.
const defaultCenter = { lat: 53.35014, lng: -6.266155 };
// Map container style.
const containerStyle = { width: "100%", height: "100%" };

class Coord {
  lat: number;
  lon: number;

  constructor(lat: number, lon: number) {
    this.lat = lat;
    this.lon = lon;
  }

  intoLatLng() {
    return {
      lat: this.lat,
      lng: this.lon,
    };
  }
}

const Route: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;

  // State to store the search coordinate and the route path.
  const [searchCoord, setSearchCoord] = useState<Coord | null>(null);
  const [routePath, setRoutePath] = useState<Coord[]>([]);
  const mapRef = useRef<google.maps.Map | null>(null);

  const onMapLoad = (map: google.maps.Map) => {
    mapRef.current = map;
  };

  // Callback when a place is selected via the external search input.
  const handlePlaceSelected = (lat: number, lng: number) => {
    console.log("Selected coordinates:", lat, lng);
    const start = new Coord(lat, lng);
    setSearchCoord(start);

    // Call your backend endpoint with start and Trinity College coordinates.
    fetch(
      `http://localhost:8000/api/find_path?start_lat=${start.lat}&start_lon=${start.lon}&goal_lat=${trinityCollege.lat}&goal_lon=${trinityCollege.lng}`,
    )
      .then((res) => res.json())
      .then((data: Coord[]) => {
        const classes = data
          .map((c) => new Coord(c.lat, c.lon));
        setRoutePath(classes);

        // Adjust map bounds to fit the route.
        if (mapRef.current) {
          const bounds = new google.maps.LatLngBounds();
          data
            .forEach((c) => bounds.extend(c.intoLatLng()));
          mapRef.current.fitBounds(bounds);
        }
      })
      .catch((error) => console.error("Error fetching route:", error));

    if (mapRef.current) {
      mapRef.current.panTo({ lat, lng });
    }
  };

  // --- Mobile History Panel Logic ---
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
            toValue: height * 0.8,
            useNativeDriver: false,
          }).start();
        } else {
          Animated.spring(panelHeight, {
            toValue: initialPanelHeight,
            useNativeDriver: false,
          }).start();
        }
      },
    }),
  ).current;

  // Sample History Items for demonstration.
  const historyItems: HistoryItem[] = [
    { id: 1, title: "Bus 25B", timeRange: "14:10 - 14:42", duration: "32 min" },
    { id: 2, title: "Bus 16", timeRange: "12:30 - 13:02", duration: "32 min" },
    {
      id: 3,
      title: "Train DART",
      timeRange: "13:05 - 13:35",
      duration: "30 min",
    },
    {
      id: 4,
      title: "Luas Red",
      timeRange: "11:15 - 11:45",
      duration: "30 min",
    },
  ];

  // --- Render for Desktop ---
  if (isDesktop) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <LoadScript
          googleMapsApiKey="AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU"
          libraries={["places"]}
        >
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={defaultCenter}
            zoom={13}
            onLoad={onMapLoad}
          >
            {searchCoord && (
              <Marker position={searchCoord.intoLatLng()} label="Search" />
            )}
            <Marker position={trinityCollege} label="Trinity" />
            {routePath.length > 0 && (
              <Polyline
                path={routePath.map((c) => c.intoLatLng())}
                options={{
                  strokeColor: "#0F55FA",
                  strokeOpacity: 1,
                  strokeWeight: 4,
                }}
              />
            )}
          </GoogleMap>
        </LoadScript>
        {/* External search input for desktop positioned to the left with 35% width and margin */}
        <View style={styles.searchContainerDesktop}>
          <GooglePlacesInput onPlaceSelected={handlePlaceSelected} />
        </View>
        <View style={styles.desktopOverlay} pointerEvents="none">
          <View style={styles.desktopHistory} pointerEvents="auto">
            <History items={historyItems} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // --- Render for Mobile ---
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <LoadScript
        googleMapsApiKey="AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU"
        libraries={["places"]}
      >
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={defaultCenter}
          zoom={13}
          onLoad={onMapLoad}
        >
          {searchCoord && (
            <Marker position={searchCoord.intoLatLng()} label="Search" />
          )}
          <Marker position={trinityCollege} label="Trinity" />
          {routePath.length > 0 && (
            <Polyline
              path={routePath.map((c) => c.intoLatLng())}
              options={{
                strokeColor: "#0F55FA",
                strokeOpacity: 1,
                strokeWeight: 4,
              }}
            />
          )}
        </GoogleMap>
      </LoadScript>
      {/* External search input overlay for mobile */}
      <View style={styles.searchContainerMobile}>
        <GooglePlacesInput onPlaceSelected={handlePlaceSelected} />
      </View>
      <View style={styles.overlayContainer} pointerEvents="none">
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
  container: { flex: 1 },
  overlayContainer: { ...StyleSheet.absoluteFillObject },
  desktopOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  searchContainerDesktop: {
    position: "absolute",
    top: 20,
    left: 20,
    width: "35%",
    margin: 10,
    zIndex: 10,
  },
  searchContainerMobile: {
    position: "absolute",
    top: 30,
    left: 20,
    right: 20,
    zIndex: 10,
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
  dragHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#ccc",
    alignSelf: "center",
    marginBottom: 10,
  },
});

export default Route;
