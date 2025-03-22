import { Icon } from "react-native-elements"
import React from "react"
import { useRef, useState, useEffect } from "react"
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

// Panel position enum
enum PanelPosition {
  COLLAPSED = "collapsed",
  MIDDLE = "middle",
  EXPANDED = "expanded",
}

// Modify the createMarkerIcon function to create circle markers
const createCircleMarker = (color: string, scale = 1) => {
  if (typeof window !== "undefined" && window.google) {
    return {
      path: window.google.maps.SymbolPath.CIRCLE,
      fillColor: color,
      fillOpacity: 1,
      strokeWeight: 2,
      strokeColor: "#FFFFFF",
      scale: 10 * scale,
    }
  }
  return null
}

// Add this function after the createCircleMarker function
const createPath = (type: string, color: string, weight = 6) => {
  if (typeof window !== "undefined" && window.google) {
    const options: google.maps.PolylineOptions = {
      strokeColor: color,
      strokeWeight: weight,
      strokeOpacity: 1,
    }

    // Apply different line styles based on type
    if (type === "dotted") {
      options.strokeOpacity = 0
      options.icons = [
        {
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: weight / 2,
            fillColor: color,
            fillOpacity: 1,
            strokeWeight: 0,
          },
          repeat: `${weight * 2}px`,
        },
      ]
    } else if (type === "dashed") {
      options.strokeOpacity = 1
      options.icons = [
        {
          icon: {
            path: "M 0,-1 0,1",
            strokeOpacity: 1,
            strokeWeight: weight,
            scale: 3,
          },
          repeat: "20px",
        },
      ]
    }

    return options
  }

  // Fallback options if window.google is not available
  return {
    strokeColor: color,
    strokeOpacity: 1,
    strokeWeight: weight,
  }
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
  const mapRef = useRef<any>(null)

  const onMapLoad = (map: any) => {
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
        if (mapRef.current && typeof window !== "undefined" && window.google) {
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

  // Add a state to track which button is clicked
  const [clickedButton, setClickedButton] = useState<string | null>(null)

  // Modify the button press handlers to set the clicked button
  const handleBusPress = () => {
    console.log("Bus stops button pressed")
    setClickedButton("bus")
  }

  const handleDartPress = () => {
    console.log("Train stops button pressed")
    setClickedButton("dart")
    
  }

  const handleLuasPress = () => {
    console.log("Tram stops button pressed")
    setClickedButton("luas")
  }

  // Add a function to reset the search and clicked button
  const handleResetSearch = () => {
    setHasSearched(false)
    setSearchCoord(null)
    setRoutePath([])
    setClickedButton(null)
  }

  // Add a function to handle swapping locations
  const handleSwapLocations = () => {
    // In a real app, you would swap start and end locations
    console.log("Swap locations")
  }

  // --- Mobile History Panel Logic ---
  // Define heights for different states of the panel
  const collapsedPanelHeight = 30 // Just enough for the drag handle
  const middlePanelHeight = 250 // Default middle position
  const expandedPanelHeight = height * 0.8 // Expanded position (80% of screen)

  // Track current panel position
  const [panelPosition, setPanelPosition] = useState<PanelPosition>(PanelPosition.MIDDLE)
  const panelHeight = useRef(new Animated.Value(middlePanelHeight)).current

  // Update panel height when position changes
  useEffect(() => {
    let targetHeight: number

    switch (panelPosition) {
      case PanelPosition.COLLAPSED:
        targetHeight = collapsedPanelHeight
        break
      case PanelPosition.MIDDLE:
        targetHeight = middlePanelHeight
        break
      case PanelPosition.EXPANDED:
        targetHeight = expandedPanelHeight
        break
    }

    Animated.spring(panelHeight, {
      toValue: targetHeight,
      tension: 40,
      friction: 10,
      useNativeDriver: false,
    }).start()
  }, [panelPosition, collapsedPanelHeight, middlePanelHeight, expandedPanelHeight])

  // Move to next position based on direction
  const moveToNextPosition = (direction: "up" | "down") => {
    if (direction === "up") {
      if (panelPosition === PanelPosition.COLLAPSED) {
        setPanelPosition(PanelPosition.MIDDLE)
      } else if (panelPosition === PanelPosition.MIDDLE) {
        setPanelPosition(PanelPosition.EXPANDED)
      }
    } else {
      // direction === 'down'
      if (panelPosition === PanelPosition.EXPANDED) {
        setPanelPosition(PanelPosition.MIDDLE)
      } else if (panelPosition === PanelPosition.MIDDLE) {
        setPanelPosition(PanelPosition.COLLAPSED)
      }
    }
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only respond to vertical gestures
        return Math.abs(gestureState.dy) > Math.abs(gestureState.dx) && Math.abs(gestureState.dy) > 5
      },
      onPanResponderMove: (_, gestureState) => {
        // Get current height based on position
        let currentHeight: number
        switch (panelPosition) {
          case PanelPosition.COLLAPSED:
            currentHeight = collapsedPanelHeight
            break
          case PanelPosition.MIDDLE:
            currentHeight = middlePanelHeight
            break
          case PanelPosition.EXPANDED:
            currentHeight = expandedPanelHeight
            break
        }

        // Calculate new height based on gesture
        let newHeight = currentHeight - gestureState.dy

        // Constrain height to valid range
        if (newHeight > expandedPanelHeight) newHeight = expandedPanelHeight
        if (newHeight < collapsedPanelHeight) newHeight = collapsedPanelHeight

        // Update panel height during drag
        panelHeight.setValue(newHeight)
      },
      onPanResponderRelease: (_, gestureState) => {
        // Detect flick based on velocity
        const isFlickUp = gestureState.vy < -0.5
        const isFlickDown = gestureState.vy > 0.5

        if (isFlickUp) {
          moveToNextPosition("up")
        } else if (isFlickDown) {
          moveToNextPosition("down")
        } else {
          // If not a flick, determine position based on current height and direction
          // @ts-ignore
          const currentHeight = panelHeight.__getValue()

          // Determine closest position based on current height
          if (currentHeight < (collapsedPanelHeight + middlePanelHeight) / 2) {
            setPanelPosition(PanelPosition.COLLAPSED)
          } else if (currentHeight < (middlePanelHeight + expandedPanelHeight) / 2) {
            setPanelPosition(PanelPosition.MIDDLE)
          } else {
            setPanelPosition(PanelPosition.EXPANDED)
          }
        }
      },
    }),
  ).current

  // Add custom CSS for marker labels
  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const style = document.createElement("style")
      style.textContent = `
      .marker-label {
        background-color: rgba(0, 0, 0, 0.7) !important;
        border-radius: 4px !important;
        padding: 4px 8px !important;
        margin-top: 8px !important;
        font-family: Arial, sans-serif !important;
        text-align: center !important;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2) !important;
      }
    `
      document.head.appendChild(style)

      return () => {
        document.head.removeChild(style)
      }
    }
  }, [])

  // Add web-specific hover styles
  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const style = document.createElement("style")
      style.textContent = `
      .map-button:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.15);
      }
      `
      document.head.appendChild(style)

      return () => {
        document.head.removeChild(style)
      }
    }
  }, [])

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

  // Map type change handler
  const handleMapTypeChange = (type: string) => {
    setMapType(type)
  }

  // Create marker icons without relying on window.google
  const createMarkerIcon = (url: string, anchorX: number, anchorY: number) => {
    if (typeof window !== "undefined" && window.google) {
      return {
        url,
        scaledSize: new window.google.maps.Size(36, 36),
        anchor: new window.google.maps.Point(anchorX, anchorY),
      }
    }
    return null
  }

  // Add a new state to track when the user is actively searching
  const [isSearching, setIsSearching] = useState(false);

  // Modify the renderTransportButtons function to handle different positioning
  const renderTransportButtons = (isDesktopView: boolean) => {
    // Hide buttons completely when actively searching
    if (isSearching) return null;
  
    // If searching and no button is clicked, don't show any buttons
    if (hasSearched && !clickedButton) return null;
    
    // Create the buttons content
    const buttonsContent = (
      <>
        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.8}
          onPress={handleBusPress}
          {...(Platform.OS === "web" ? { className: "map-button" } : {})}
        >
          <Icon name="bus" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
          <Text style={styles.buttonText}>{isDesktopView ? "Bus Stops" : "Bus"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.buttonMargin]}
          activeOpacity={0.8}
          onPress={handleLuasPress}
          {...(Platform.OS === "web" ? { className: "map-button" } : {})}
        >
          <Icon name="train" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
          <Text style={styles.buttonText}>{isDesktopView ? "Luas Stops" : "Luas"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.buttonMargin]}
          activeOpacity={0.8}
          onPress={handleDartPress}
          {...(Platform.OS === "web" ? { className: "map-button" } : {})}
        >
          <Icon name="subway" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
          <Text style={styles.buttonText}>{isDesktopView ? "Dart Stops" : "Dart"}</Text>
        </TouchableOpacity>
      </>
    );
    
    // If searching and a button is clicked, only show that button
    if (hasSearched && clickedButton) {
      if (clickedButton === "bus") {
        return (
          <View style={isDesktopView ? styles.topButtonContainer : styles.topButtonContainerMobile}>
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handleBusPress}
              {...(Platform.OS === "web" ? { className: "map-button" } : {})}
            >
              <Icon name="bus" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
              <Text style={styles.buttonText}>{isDesktopView ? "Bus Stops" : "Bus"}</Text>
            </TouchableOpacity>
          </View>
        );
      } else if (clickedButton === "luas") {
        return (
          <View style={isDesktopView ? styles.topButtonContainer : styles.topButtonContainerMobile}>
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handleLuasPress}
              {...(Platform.OS === "web" ? { className: "map-button" } : {})}
            >
              <Icon name="train" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
              <Text style={styles.buttonText}>{isDesktopView ? "Luas Stops" : "Luas"}</Text>
            </TouchableOpacity>
          </View>
        );
      } else if (clickedButton === "dart") {
        return (
          <View style={isDesktopView ? styles.topButtonContainer : styles.topButtonContainerMobile}>
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handleDartPress}
              {...(Platform.OS === "web" ? { className: "map-button" } : {})}
            >
              <Icon name="subway" type="font-awesome" size={16} color="#5f6368" style={styles.icon} />
              <Text style={styles.buttonText}>{isDesktopView ? "Dart Stops" : "Dart"}</Text>
            </TouchableOpacity>
          </View>
        );
      }
    }
    
    // If searching, show buttons at the top
    if (hasSearched) {
      return (
        <View style={isDesktopView ? styles.topButtonContainer : styles.topButtonContainerMobile}>
          {buttonsContent}
        </View>
      );
    }
    
    // If not searching, show buttons at the bottom
    return (
      <View style={isDesktopView ? styles.buttonContainer : styles.buttonContainerMobile}>
        {buttonsContent}
      </View>
    );
  };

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
            {searchCoord && (
              <Marker
                position={searchCoord.intoLatLng()}
                // @ts-ignore
                icon={createMarkerIcon(
                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 24 24' fill='%23DB4437' stroke='%23ffffff' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'%3E%3C/path%3E%3Ccircle cx='12' cy='10' r='3'%3E%3C/circle%3E%3C/svg%3E",
                18,
                36,
              )}
            />
          )}
          <Marker
            position={trinityCollege}
            // @ts-ignore
            icon={createCircleMarker("#0F55FA", 1.2)}
          />
          {routePath.length > 0 && (
            <Polyline path={routePath.map((c) => c.intoLatLng())} options={createPath("dashed", "#0F55FA", 8)} />
          )}
        </GoogleMap>
      </LoadScript>
      {/* Map Type Toggle */}
      <MapTypeToggle mapType={mapType} onMapTypeChange={handleMapTypeChange} />

      {/* External search input for desktop positioned to the left with 35% width and margin */}
      <View style={styles.searchContainerDesktop}>
        {hasSearched && renderTransportButtons(true)}
        {!hasSearched ? (
          <RouteInput 
            onPlaceSelected={handlePlaceSelected} 
            onSearchStateChange={setIsSearching} 
          />
        ) : (
          <RouteInput
            startAddress="Trinity College Dublin, College Green, Dublin"
            endAddress={searchedLocation}
            onStartPress={() => handleResetSearch()}
            onEndPress={() => console.log("End location pressed")}
            onSwapPress={handleSwapLocations}
          />
        )}
        {!hasSearched && renderTransportButtons(true)}
      </View>
      <View style={styles.desktopOverlay} pointerEvents="none">
        <View style={styles.desktopHistory} pointerEvents="auto">
          <History items={historyItems} />
        </View>
      </View>
    </SafeAreaView>
  )
}

  // Update the mobile render to use the new button positioning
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
          {searchCoord && (
            <Marker
              position={searchCoord.intoLatLng()}
              // @ts-ignore
              icon={createMarkerIcon(
                "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 24 24' fill='%23DB4437' stroke='%23ffffff' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'%3E%3C/path%3E%3Ccircle cx='12' cy='10' r='3'%3E%3C/circle%3E%3C/svg%3E",
              18,
              36,
            )}
          />
        )}
        <Marker
          position={trinityCollege}
          // @ts-ignore
          icon={createCircleMarker("#0F55FA", 1.2)}
        />
        {routePath.length > 0 && (
          <Polyline path={routePath.map((c) => c.intoLatLng())} options={createPath("dotted", "#0F55FA", 8)} />
        )}
      </GoogleMap>
    </LoadScript>
    {/* Map Type Toggle */}
    <MapTypeToggle mapType={mapType} onMapTypeChange={handleMapTypeChange} />

    {/* External search input overlay for mobile */}
    <View style={styles.searchContainerMobile}>
      {hasSearched && renderTransportButtons(false)}
      {!hasSearched ? (
        <RouteInput onPlaceSelected={handlePlaceSelected} onSearchStateChange={setIsSearching} />
      ) : (
        <RouteInput
          startAddress="Trinity College Dublin, College Green, Dublin"
          endAddress={searchedLocation}
          onStartPress={() => handleResetSearch()}
          onEndPress={() => console.log("End location pressed")}
          onSwapPress={handleSwapLocations}
        />
      )}
      {!hasSearched && renderTransportButtons(false)}
    </View>
    <View style={styles.overlayContainer} pointerEvents="none">
      <Animated.View
        style={[styles.historyPanel, { height: panelHeight }]}
        pointerEvents="auto"
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={styles.dragHandleContainer}
          onPress={() => {
            // Toggle between positions on tap
            if (panelPosition === PanelPosition.COLLAPSED) {
              setPanelPosition(PanelPosition.MIDDLE)
            } else if (panelPosition === PanelPosition.MIDDLE) {
              setPanelPosition(PanelPosition.EXPANDED)
            } else {
              setPanelPosition(PanelPosition.MIDDLE)
            }
          }}
          activeOpacity={0.7}
        >
          <View style={styles.dragHandle} />
        </TouchableOpacity>
        <History items={historyItems} />
      </Animated.View>
    </View>
  </SafeAreaView>
)}

// Add new styles for top button positioning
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
    overflow: "hidden",
  },
  dragHandleContainer: {
    height: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -5,
    marginBottom: 5,
    width: "100%",
  },
  dragHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#ccc",
    alignSelf: "center",
  },
  buttonContainer: {
    position: "absolute",
    left: 10,
    zIndex: 10,
    flexDirection: "row",
    top: 80, // Position below search when not searching
  },
  buttonContainerMobile: {
    position: "absolute",
    left: 10,
    zIndex: 10,
    flexDirection: "row",
    top: 80, // Position below search when not searching
  },
  topButtonContainer: {
    flexDirection: "row",
    marginBottom: 10,
    zIndex: 10,
  },
  topButtonContainerMobile: {
    flexDirection: "row",
    marginBottom: 10,
    zIndex: 10,
    justifyContent: "center",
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
    ...(Platform.OS === "web"
      ? {
          cursor: "pointer" as any,
          // Remove the hover styles from here as they're not valid React Native styles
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
    right: 10,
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
          cursor: "pointer" as any,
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
  markerLabel: {
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 8,
    borderRadius: 4,
    marginTop: 8,
    fontFamily: "Arial, sans-serif",
    textAlign: "center",
  },
})

export default Route

