"use client"

import { Icon } from "react-native-elements"
import React from "react"
import { useRef, useState } from "react"
import {
  Animated,
  PanResponder,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  Text,
  View,
  Platform,
} from "react-native"
import { StatusBar } from "expo-status-bar"
import { GoogleMap, LoadScript, Marker, Polyline } from "@react-google-maps/api"
import History, { type HistoryItem } from "./History" // History panel component
import RouteInput from "./RouteInput"

// Coordinates for Trinity College Dublin.
const trinityCollege = { lat: 53.343793, lng: -6.254572 }
// Default center for the map.
const defaultCenter = { lat: 53.35014, lng: -6.266155 }
// Map container style.
const containerStyle = { width: "100%", height: "100%" }

declare global {
  interface Window {
    google: any
  }
}

class Coord {
  lat: number
  lon: number

  constructor(lat: number, lon: number) {
    this.lat = lat
    this.lon = lon
  }

  intoLatLng() {
    return {
      lat: this.lat,
      lng: this.lon,
    }
  }
}

// Map Type Toggle Component
const MapTypeToggle = ({ mapType, onMapTypeChange }: { mapType: string; onMapTypeChange: (type: string) => void }) => {
  return (
    <View style={styles.mapTypeContainer}>
      <TouchableOpacity
        style={[styles.mapTypeButton, mapType === "roadmap" && styles.mapTypeButtonActive]}
        onPress={() => onMapTypeChange("roadmap")}
        activeOpacity={0.8}
      >
        <Text style={[styles.mapTypeText, mapType === "roadmap" && styles.mapTypeTextActive]}>Map</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.mapTypeButton, mapType === "satellite" && styles.mapTypeButtonActive]}
        onPress={() => onMapTypeChange("satellite")}
        activeOpacity={0.8}
      >
        <Text style={[styles.mapTypeText, mapType === "satellite" && styles.mapTypeTextActive]}>Satellite</Text>
      </TouchableOpacity>
    </View>
  )
}

const Route: React.FC = () => {
  const { width, height } = useWindowDimensions()
  const isDesktop = width >= 768

  // Add a new state to track whether a search has been completed
  const [hasSearched, setHasSearched] = useState(false)
  const [searchedLocation, setSearchedLocation] = useState("")

  const [mapType, setMapType] = useState<string>("roadmap")

  // State to store the search coordinate and the route path.
  const [searchCoord, setSearchCoord] = useState<Coord | null>(null)
  const [routePath, setRoutePath] = useState<Coord[]>([])
  const mapRef = useRef<google.maps.Map | null>(null)

  const onMapLoad = (map: google.maps.Map) => {
    mapRef.current = map
  }

  // Modify the handlePlaceSelected function to set hasSearched to true and store the location name
  const handlePlaceSelected = (lat: number, lng: number, placeName = "") => {
    console.log("Selected coordinates:", lat, lng)
    const start = new Coord(lat, lng)
    setSearchCoord(start)
    setSearchedLocation(placeName || `${lat}, ${lng}`)
    setHasSearched(true)

    // Call your backend endpoint with start and Trinity College coordinates.
    fetch(
      `http://localhost:8000/api/find_path?start_lat=${start.lat}&start_lon=${start.lon}&goal_lat=${trinityCollege.lat}&goal_lon=${trinityCollege.lng}`,
    )
      .then((res) => res.json())
      .then((data: Coord[]) => {
        const classes = data.map((c) => new Coord(c.lat, c.lon))
        setRoutePath(classes)

        // Adjust map bounds to fit the route.
        if (mapRef.current) {
          const bounds = new window.google.maps.LatLngBounds()
          data.forEach((c) => bounds.extend(new window.google.maps.LatLng(c.lat, c.lon)))
          mapRef.current.fitBounds(bounds)
        }
      })
      .catch((error) => console.error("Error fetching route:", error))

    if (mapRef.current) {
      mapRef.current.panTo({ lat, lng })
    }
  }

  // Add a function to reset the search
  const handleResetSearch = () => {
    setHasSearched(false)
    setSearchCoord(null)
    setRoutePath([])
  }

  // Add a function to handle swapping locations
  const handleSwapLocations = () => {
    // In a real app, you would swap start and end locations
    console.log("Swap locations")
  }

  // --- Mobile History Panel Logic ---
  const initialPanelHeight = 250
  const panelHeight = useRef(new Animated.Value(initialPanelHeight)).current
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderMove: (evt, gestureState) => {
        let newHeight = initialPanelHeight - gestureState.dy
        if (newHeight > height) newHeight = height
        if (newHeight < initialPanelHeight) newHeight = initialPanelHeight
        panelHeight.setValue(newHeight)
      },
      onPanResponderRelease: (evt, gestureState) => {
        const newHeight = initialPanelHeight - gestureState.dy
        if (newHeight > height * 0.5) {
          Animated.spring(panelHeight, {
            toValue: height * 0.8,
            useNativeDriver: false,
          }).start()
        } else {
          Animated.spring(panelHeight, {
            toValue: initialPanelHeight,
            useNativeDriver: false,
          }).start()
        }
      },
    }),
  ).current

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
  ]

  // Button press handlers
  const handleBusPress = () => {
    console.log("Bus stops button pressed")
    // Add your bus stops logic here
  }

  const handleTrainPress = () => {
    console.log("Train stops button pressed")
    // Add your train stops logic here
  }

  const handleTramPress = () => {
    console.log("Tram stops button pressed")
    // Add your tram stops logic here
  }

  // Map type change handler
  const handleMapTypeChange = (type: string) => {
    setMapType(type)
  }

  // --- Render for Desktop ---
  if (isDesktop) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <LoadScript googleMapsApiKey="AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU" libraries={["places"]}>
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={defaultCenter}
            zoom={13}
            onLoad={onMapLoad}
            mapTypeId={mapType as any}
            options={{
              mapTypeControl: false, // Disable default map type control
              fullscreenControl: false,
            }}
          >
            {searchCoord && <Marker position={searchCoord.intoLatLng()} label="Search" />}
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
        {/* Map Type Toggle */}
        <MapTypeToggle mapType={mapType} onMapTypeChange={handleMapTypeChange} />

        {/* External search input for desktop positioned to the left with 35% width and margin */}
        <View style={styles.searchContainerDesktop}>
          {!hasSearched ? (
            <RouteInput onPlaceSelected={handlePlaceSelected} />
          ) : (
            <RouteInput
              startAddress={searchedLocation}
              endAddress="Trinity College Dublin, College Green, Dublin"
              onStartPress={() => handleResetSearch()}
              onEndPress={() => console.log("End location pressed")}
              onSwapPress={handleSwapLocations}
            />
          )}
          <View
            style={[
              styles.buttonContainer,
              { top: hasSearched ? 120 : 80 }, // Adjust top position based on hasSearched
            ]}
          >
            <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={handleBusPress}>
              <Icon name="bus" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
              <Text style={styles.buttonText}>Bus Stops</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.buttonMargin]}
              activeOpacity={0.8}
              onPress={handleTrainPress}
            >
              <Icon name="train" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
              <Text style={styles.buttonText}>Train Stops</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.buttonMargin]}
              activeOpacity={0.8}
              onPress={handleTramPress}
            >
              <Icon name="subway" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
              <Text style={styles.buttonText}>Tram Stops</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.desktopOverlay} pointerEvents="none">
          <View style={styles.desktopHistory} pointerEvents="auto">
            <History items={historyItems} />
          </View>
        </View>
      </SafeAreaView>
    )
  }

  // --- Render for Mobile ---
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <LoadScript googleMapsApiKey="AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU" libraries={["places"]}>
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={defaultCenter}
          zoom={13}
          onLoad={onMapLoad}
          mapTypeId={mapType as any}
          options={{
            mapTypeControl: false, // Disable default map type control
            fullscreenControl: false,
          }}
        >
          {searchCoord && <Marker position={searchCoord.intoLatLng()} label="Search" />}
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
      {/* Map Type Toggle */}
      <MapTypeToggle mapType={mapType} onMapTypeChange={handleMapTypeChange} />

      {/* External search input overlay for mobile */}
      <View style={styles.searchContainerMobile}>
        {!hasSearched ? (
          <RouteInput onPlaceSelected={handlePlaceSelected} />
        ) : (
          <RouteInput
            startAddress={searchedLocation}
            endAddress="Trinity College Dublin, College Green, Dublin"
            onStartPress={() => handleResetSearch()}
            onEndPress={() => console.log("End location pressed")}
            onSwapPress={handleSwapLocations}
          />
        )}
        <View
          style={[
            styles.buttonContainerMobile,
            { top: hasSearched ? 120 : 80 }, // Adjust top position based on hasSearched
          ]}
        >
          <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={handleBusPress}>
            <Icon name="bus" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
            <Text style={styles.buttonText}>Bus</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.button, styles.buttonMargin]} activeOpacity={0.8} onPress={handleTrainPress}>
            <Icon name="train" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
            <Text style={styles.buttonText}>Train</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.button, styles.buttonMargin]} activeOpacity={0.8} onPress={handleTramPress}>
            <Icon name="subway" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
            <Text style={styles.buttonText}>Tram</Text>
          </TouchableOpacity>
        </View>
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
  )
}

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
  buttonContainer: {
    position: "absolute",
    left: 10,
    zIndex: 10,
    flexDirection: "row",
    // top is now set dynamically
  },
  buttonContainerMobile: {
    position: "absolute",
    left: 10,
    zIndex: 10,
    flexDirection: "row",
    // top is now set dynamically
  },
  button: {
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
    marginTop: 10,
    ...(Platform.OS === "web"
      ? {
          cursor: "pointer",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          ":hover": {
            transform: "translateY(-1px)",
            boxShadow: "0 4px 8px rgba(0,0,0,0.15)",
          },
        }
      : {}),
  },
  buttonMargin: {
    marginLeft: 8,
  },
  icon: {
    marginRight: 8,
  },
  buttonText: {
    fontSize: 12,
    color: "#5f6368",
  },
  mapTypeContainer: {
    position: "absolute",
    top: 10,
    right: 270,
    backgroundColor: "white",
    borderRadius: 4,
    flexDirection: "row",
    overflow: "hidden",
    zIndex: 10,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  mapTypeButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "white",
    ...(Platform.OS === "web"
      ? {
          cursor: "pointer",
        }
      : {}),
  },
  mapTypeButtonActive: {
    backgroundColor: "#f1f1f1",
  },
  mapTypeText: {
    fontSize: 12,
    color: "#5f6368",
  },
  mapTypeTextActive: {
    color: "#1a73e8",
    fontWeight: "bold",
  },
})

export default Route
