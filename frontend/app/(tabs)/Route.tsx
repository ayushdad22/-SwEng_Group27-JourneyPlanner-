"use client";

import { Icon } from "react-native-elements";
import React from "react";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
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
import History, { type HistoryItem } from "./History"; // History panel component
import RouteInput from "./RouteInput";
import API_URL from "../../constants/API_URL.ts";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Coordinates for Trinity College Dublin.
const trinityCollege = { lat: 53.343793, lng: -6.254572 };
// Default center for the map.
const defaultCenter = { lat: 53.35014, lng: -6.266155 };
// Map container style.
const containerStyle = { width: "100%", height: "100%" };

declare global {
  interface Window {
    google: any;
  }
}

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

// Define interfaces for the journey planner API response
// Define a Stop interface
interface JourneyInstruction {
  type: string
  icon: string
  startTime: string
  endTime: string
  startLocation: string
  endLocation: string
  duration: string
  distance?: string
  routeName?: string
  stopCount?: number
  stopId?: string
}
interface Stop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  arrival_time?: string;
  departure_time?: string;
}

interface Bus {
  name: string;
  lat: number;
  lon: number;
  timestamp: number;
}
// Update the JourneyPlannerLeg interface to include the proper stops type
interface JourneyPlannerLeg {
  type: string;
  distance_meters: number;
  departure_time: string;
  arrival_time: string;
  duration_seconds: number;
  instructions: Array<{
    text: string;
    street_name: string;
  }>;
  stops: Array<{
    lat: number;
    lon: number;
    name: string;
    id: string;
    arrival_time: any;
    departure_time: any;
    stop_name: string;
    time: string;
  }>;
  coordinates: number[][];
  route?: Array<{
    route_id: string;
    route_short_name: string;
    route_long_name: string;
  }>;
}

// Add a new interface for instruction markers
interface InstructionMarker {
  position: Coord;
  instruction: string;
  streetName: string;
  isStart?: boolean;
  isEnd?: boolean;
}

// Add a new interface for stop markers
interface StopMarker {
  position: Coord;
  name: string;
  id: string;
  arrivalTime?: string;
  departureTime?: string;
}

// Define the JourneyPlannerResponse interface
interface JourneyPlannerResponse {
  legs: JourneyPlannerLeg[];
}

// Map Type Toggle Component
const MapTypeToggle = (
  { mapType, onMapTypeChange }: {
    mapType: string;
    onMapTypeChange: (type: string) => void;
  },
) => {
  return (
    <View style={styles.mapTypeContainer}>
      <TouchableOpacity
        style={[
          styles.mapTypeButton,
          mapType === "roadmap" && styles.mapTypeButtonActive,
        ]}
        onPress={() => onMapTypeChange("roadmap")}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.mapTypeText,
            mapType === "roadmap" && styles.mapTypeTextActive,
          ]}
        >
          Map
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.mapTypeButton,
          mapType === "satellite" && styles.mapTypeButtonActive,
        ]}
        onPress={() => onMapTypeChange("satellite")}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.mapTypeText,
            mapType === "satellite" && styles.mapTypeTextActive,
          ]}
        >
          Satellite
        </Text>
      </TouchableOpacity>
    </View>
  );
};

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
    };
  }
  return null;
};

// Add this function after the createCircleMarker function
const createPath = (type: string, color: string, weight = 6) => {
  if (typeof window !== "undefined" && window.google) {
    const options: google.maps.PolylineOptions = {
      strokeColor: color,
      strokeWeight: weight,
      strokeOpacity: 1,
    };

    // Apply different line styles based on type
    if (type === "dotted") {
      options.strokeOpacity = 0;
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
      ];
    } else if (type === "dashed") {
      options.strokeOpacity = 1;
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
      ];
    }

    return options;
  }

  // Fallback options if window.google is not available
  return {
    strokeColor: color,
    strokeOpacity: 1,
    strokeWeight: weight,
  };
};

// Create a function to format time
const formatTime = (timeString: string): string => {
  const date = new Date(timeString);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const Route: React.FC = () => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 768;

  // Add a new state to track whether a search has been completed
  const [hasSearched, setHasSearched] = useState(false);
  const [searchedLocation, setSearchedLocation] = useState("");

  const [mapType, setMapType] = useState<string>("roadmap");

  // State to store the search coordinate and the route path.
  const [searchCoord, setSearchCoord] = useState<Coord | null>(null);
  // Update state to store route segments by type
  const [walkingRoutes, setWalkingRoutes] = useState<Array<Array<Coord>>>([]);
  const [transitRoutes, setTransitRoutes] = useState<Array<Array<Coord>>>([]);
  // Add a new state to store instruction markers
  const [instructionMarkers, setInstructionMarkers] = useState<
    InstructionMarker[]
  >([]);
  // Add a new state to store stop markers
  const [stopMarkers, setStopMarkers] = useState<
    Array<{
      position: Coord;
      name: string;
      time: string;
    }>
  >([]);
  const mapRef = useRef<any>(null);

  const onMapLoad = (map: any) => {
    mapRef.current = map;
  };

  // Add a new state to track the user's current location
  const [currentLocation, setCurrentLocation] = useState<Coord | null>(null);

  // Add a function to get the user's current location
  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = new Coord(
            position.coords.latitude,
            position.coords.longitude,
          );
          setCurrentLocation(userLocation);

          // Center the map on the user's location
          if (mapRef.current) {
            mapRef.current.panTo({
              lat: userLocation.lat,
              lng: userLocation.lon,
            });
          }
        },
        (error) => {
          console.error("Error getting user location:", error);
        },
      );
    } else {
      console.error("Geolocation is not supported by this browser.");
    }
  };

  // Call getUserLocation when the component mounts
  useEffect(() => {
    getUserLocation();
  }, []);

  // Format date for the API
  const formatDate = (date: Date): string => {
    return date.toISOString();
  };

  // Add helper function to create route segments between stops
  const createSegmentsBetweenStops = (
    leg: JourneyPlannerLeg,
    allCoords: Coord[],
  ): {
    walking: Array<Coord[]>;
    transit: Array<Coord[]>;
    stopMarkers: StopMarker[];
  } => {
    const walking: Array<Coord[]> = [];
    const transit: Array<Coord[]> = [];
    const markers: StopMarker[] = [];

    // If there are no stops or only one stop, treat as a single segment
    if (!leg.stops || leg.stops.length <= 1) {
      if (leg.type === "walk") {
        walking.push(allCoords);
      } else {
        transit.push(allCoords);
      }
      return { walking, transit, stopMarkers: markers };
    }

    // Convert stops to stop markers and collect their coordinates
    const stopCoords: Coord[] = leg.stops.map((stop) => {
      const position = new Coord(stop.lat, stop.lon);
      markers.push({
        position,
        name: stop.name,
        id: stop.id,
        arrivalTime: stop.arrival_time
          ? formatTime(stop.arrival_time)
          : undefined,
        departureTime: stop.departure_time
          ? formatTime(stop.departure_time)
          : undefined,
      });
      return position;
    });

    // Find indices of stop points in the full coordinates array
    const stopIndices: number[] = [];
    for (const stopCoord of stopCoords) {
      // Find the closest coordinate in allCoords to this stop
      let closestIdx = 0;
      let minDistance = Number.MAX_VALUE;

      allCoords.forEach((coord, idx) => {
        const distance = Math.sqrt(
          Math.pow(coord.lat - stopCoord.lat, 2) +
            Math.pow(coord.lon - stopCoord.lon, 2),
        );
        if (distance < minDistance) {
          minDistance = distance;
          closestIdx = idx;
        }
      });

      stopIndices.push(closestIdx);
    }

    // Sort indices to ensure they're in order
    stopIndices.sort((a, b) => a - b);

    // Create segments between stops
    let prevIdx = 0;
    for (let i = 0; i < stopIndices.length; i++) {
      const currentIdx = stopIndices[i];

      // Segment from previous point to this stop
      if (currentIdx > prevIdx) {
        const segment = allCoords.slice(prevIdx, currentIdx + 1);
        if (leg.type === "walk") {
          walking.push(segment);
        } else {
          transit.push(segment);
        }
      }

      prevIdx = currentIdx;
    }

    // Add final segment if necessary
    if (prevIdx < allCoords.length - 1) {
      const segment = allCoords.slice(prevIdx);
      if (leg.type === "walk") {
        walking.push(segment);
      } else {
        transit.push(segment);
      }
    }

    return { walking, transit, stopMarkers: markers };
  };

  // Add states for different transit types
  const [dartRoutes, setDartRoutes] = useState<Array<Array<Coord>>>([]);
  const [luasRoutes, setLuasRoutes] = useState<Array<Array<Coord>>>([]);
  const [busRoutes, setBusRoutes] = useState<Array<Array<Coord>>>([]);
  const [otherTransitRoutes, setOtherTransitRoutes] = useState<
    Array<Array<Coord>>
  >([]);

  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const history = JSON.parse(
          await AsyncStorage.getItem("route-history") || "[]",
        );

        setHistoryItems(history);
      } catch (e) {
        await AsyncStorage.setItem("route-history", "[]");
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      await AsyncStorage.setItem("route-history", JSON.stringify(historyItems));
    })();
  }, [historyItems]);
  const [liveBuses, setLiveBuses] = useState<Bus[]>([]);

  // Add a function to fetch live bus data
  const fetchLiveBusData = (routeId: string) => {
    fetch(`${API_URL}/api/bus/search?route=${routeId}`)
      .then(res => res.json())
      .then((busData: Bus[]) => {
        console.log('Live bus data:', busData);
        setLiveBuses(prev => [...prev, ...busData]);
      })
      .catch(error => {
        console.error('Error fetching live bus data:', error);
      });
  };
   // Add a new state to store journey instructions
   const [journeyInstructions, setJourneyInstructions] = useState<JourneyInstruction[]>([]);

   // Add this function to generate journey instructions from the API response
   const generateJourneyInstructions = (data: JourneyPlannerResponse) => {
     const instructions: JourneyInstruction[] = [];
     
     data.legs.forEach((leg, index) => {
       const startTime = new Date(leg.departure_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
       const endTime = new Date(leg.arrival_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
       const duration = Math.round(leg.duration_seconds / 60);
       const distance = leg.type === 'walk' ? Math.round(leg.distance_meters) : undefined;
       
       // Determine start and end locations
       let startLocation = '';
       let endLocation = '';
       
       if (index === 0) {
         // First leg starts at the search location
         startLocation = searchedLocation;
       } else {
         // Other legs start at the end of the previous leg
         startLocation = instructions[index - 1].endLocation;
       }
       
       if (leg.stops && leg.stops.length > 0) {
         // For transit legs, use the last stop name
         endLocation = leg.stops[leg.stops.length - 1].stop_name;
       } else if (index === data.legs.length - 1) {
         // Last leg ends at the destination
         endLocation = "Destination";
       } else {
         // Default end location
         endLocation = "Next stop";
       }
       
       // Create the instruction
       const instruction: JourneyInstruction = {
         type: leg.type,
         icon: leg.type === 'walk' ? 'walking' : 'bus',
         startTime,
         endTime,
         startLocation,
         endLocation,
         duration: `About ${duration} min`,
         distance: distance ? `${distance} m` : undefined,
         stopId: leg.stops && leg.stops.length > 0 ? `${leg.stops[0].stop_name}` : undefined,
       };
       
       // Add route information for transit legs
       if (leg.type !== 'walk' && leg.route && leg.route.length > 0) {
         instruction.routeName = leg.route[0].route_short_name;
         instruction.stopCount = leg.stops ? leg.stops.length : 0;
         
         // Set the correct icon based on route type
         if (instruction.routeName === 'DART') {
           instruction.icon = 'subway';
         } else if (instruction.routeName.includes('Luas') || instruction.routeName.includes('Red') || instruction.routeName.includes('Green')) {
           instruction.icon = 'train';
         }
       }
       
       instructions.push(instruction);
     });
     
     return instructions;
   };

  // Modify the handlePlaceSelected function to use journey_planner instead of find_path
  const handlePlaceSelected = (lat: number, lng: number, placeName = "") => {
    console.log("Selected coordinates:", lat, lng);

    const start = new Coord(lat, lng);
    setSearchCoord(start);
    setSearchedLocation(placeName || `${lat}, ${lng}`);
    setHasSearched(true);

    // Use currentLocation if available, otherwise fall back to trinityCollege
    const destination = currentLocation ||
      new Coord(trinityCollege.lat, trinityCollege.lng);

    // Format the current date for the departure_time parameter
    const departureTime = formatDate(new Date());

    // Use the journey_planner API instead of find_path
    fetch(
      `${API_URL}/api/journey_planner?start_point=${start.lat},${start.lon}&end_point=${destination.lat},${destination.lon}&departure_time=${departureTime}`,
    )
      .then((res) => res.json())
      .then((data: JourneyPlannerResponse) => {
        for (const leg of data.legs) {
          const name = leg.route?.map((rt) =>
            `${rt.route_short_name}`
          ).join(" - ");
      
          const short = leg.route?.map((rt) => `${rt.route_short_name}`).join(
            " - ",
          );
          
          if (name == null || name.length == 0) continue;
          if (short == null || short.length == 0) continue;

          const timeConfig: Intl.DateTimeFormatOptions = {
            hour: "2-digit",
            minute: "2-digit",
          };

          const arrival = new Date(leg.arrival_time).toLocaleTimeString(
            "en-GB",
            timeConfig,
          );
          const departure = new Date(leg.departure_time).toLocaleTimeString(
            "en-GB",
            timeConfig,
          );

          setHistoryItems((prev) => [{
            id: historyItems.length,
            title: name,
            title_short: short,
            timeRange: `${departure} - ${arrival}`,
            duration: `${Math.round(leg.duration_seconds / 60)} min`,
          }, ...prev.slice(0, 4)]);
        }

        // Process the journey planner response
        const walkingSegments: Array<Array<Coord>> = [];
        const dartSegments: Array<Array<Coord>> = [];
        const luasSegments: Array<Array<Coord>> = [];
        const busSegments: Array<Array<Coord>> = [];
        const otherTransitSegments: Array<Array<Coord>> = [];
        const markers: Array<{ position: Coord; name: string; time: string }> =
          [];

        // Process each leg of the journey
        data.legs.forEach((leg) => {
          // Convert coordinates to Coord objects
          const coords = leg.coordinates;
          const coordObjects = coords.map((coord) =>
            new Coord(coord[1], coord[0])
          );

          // Add to appropriate segment array based on leg type
          if (leg.type === "walk") {
            walkingSegments.push(coordObjects);
          } else {
            // Check route type for transit segments
            if (leg.route && leg.route.length > 0) {
              const routeShortName = leg.route[0].route_short_name;

              if (routeShortName === "DART") {
                dartSegments.push(coordObjects);
              } else if (
                routeShortName.includes("Red") ||
                routeShortName.includes("Green")
              ) {
                luasSegments.push(coordObjects);
              } else if (/^[A-Za-z]\d+$/.test(routeShortName)) {
                // If route name is a number (possibly followed by a letter), it's likely a bus
                busSegments.push(coordObjects);
              } else {
                walkingSegments.push(coordObjects);
              }
            } else {
              // If no route info, add to other transit
              otherTransitSegments.push(coordObjects);
            }

            // Process stops for transit legs
            if (leg.stops && leg.stops.length > 0) {
              // Create markers for each stop
              leg.stops.forEach((stop, index) => {
                // Use the coordinate from the leg's coordinates array that corresponds to this stop
                if (index < coordObjects.length) {
                  markers.push({
                    position: coordObjects[index],
                    name: stop.stop_name,
                    time: new Date(stop.time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  });
                }
              });
            }
          }
        });

        data.legs.forEach(leg => {
          if (leg.route && leg.route.length > 0) {
            leg.route.forEach(route => {
              if (route.route_short_name) {
                fetchLiveBusData(route.route_short_name);
              }
            });
          }
        });

        setWalkingRoutes(walkingSegments);
        setDartRoutes(dartSegments);
        setLuasRoutes(luasSegments);
        setBusRoutes(busSegments);
        setOtherTransitRoutes(otherTransitSegments);
        setStopMarkers(markers);

        // Adjust map bounds to fit the route
        if (mapRef.current && typeof window !== "undefined" && window.google) {
          const bounds = new window.google.maps.LatLngBounds();

          // Add all coordinates to bounds
          data.legs.forEach((leg) => {
            leg.coordinates.forEach((coord) => {
              bounds.extend(new window.google.maps.LatLng(coord[1], coord[0]));
            });
          });

          mapRef.current.fitBounds(bounds);
        }
        const journeyInstructions = generateJourneyInstructions(data);
      setJourneyInstructions(journeyInstructions);
      })
      .catch((error) => console.error("Error fetching route:", error));

    if (mapRef.current) {
      mapRef.current.panTo({ lat, lng });
    }
  };

  // Add a state to track which button is clicked
  const [clickedButton, setClickedButton] = useState<string | null>(null);

  // Modify the button press handlers to set the clicked button
  const handleBusPress = () => {
    console.log("Bus stops button pressed");
    setClickedButton("bus");
  };

  const handleDartPress = () => {
    console.log("Train stops button pressed");
    setClickedButton("dart");
  };

  const handleLuasPress = () => {
    console.log("Tram stops button pressed");
    setClickedButton("luas");
  };

  // Add a function to reset the search and clicked button
  const handleResetSearch = () => {
    setHasSearched(false);
    setSearchCoord(null);
    setWalkingRoutes([]);
    setDartRoutes([]);
    setLuasRoutes([]);
    setBusRoutes([]);
    setOtherTransitRoutes([]);
    setClickedButton(null);
    setInstructionMarkers([]);
    setStopMarkers([]);
    setJourneyInstructions([])
  };

  // Add a function to handle swapping locations
  const handleSwapLocations = () => {
    // In a real app, you would swap start and end locations
    console.log("Swap locations");
  };

  // --- Mobile History Panel Logic ---
  // Define heights for different states of the panel
  const collapsedPanelHeight = 30; // Just enough for the drag handle
  const middlePanelHeight = 250; // Default middle position
  const expandedPanelHeight = height * 0.8; // Expanded position (80% of screen)

  // Track current panel position
  const [panelPosition, setPanelPosition] = useState<PanelPosition>(
    PanelPosition.MIDDLE,
  );
  const panelHeight = useRef(new Animated.Value(middlePanelHeight)).current;

  // Update panel height when position changes
  useEffect(() => {
    let targetHeight: number;

    switch (panelPosition) {
      case PanelPosition.COLLAPSED:
        targetHeight = collapsedPanelHeight;
        break;
      case PanelPosition.MIDDLE:
        targetHeight = middlePanelHeight;
        break;
      case PanelPosition.EXPANDED:
        targetHeight = expandedPanelHeight;
        break;
    }

    Animated.spring(panelHeight, {
      toValue: targetHeight,
      tension: 40,
      friction: 10,
      useNativeDriver: false,
    }).start();
  }, [
    panelPosition,
    collapsedPanelHeight,
    middlePanelHeight,
    expandedPanelHeight,
  ]);

  // Move to next position based on direction
  const moveToNextPosition = (direction: "up" | "down") => {
    if (direction === "up") {
      if (panelPosition === PanelPosition.COLLAPSED) {
        setPanelPosition(PanelPosition.MIDDLE);
      } else if (panelPosition === PanelPosition.MIDDLE) {
        setPanelPosition(PanelPosition.EXPANDED);
      }
    } else {
      // direction === 'down'
      if (panelPosition === PanelPosition.EXPANDED) {
        setPanelPosition(PanelPosition.MIDDLE);
      } else if (panelPosition === PanelPosition.MIDDLE) {
        setPanelPosition(PanelPosition.COLLAPSED);
      }
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only respond to vertical gestures
        return Math.abs(gestureState.dy) > Math.abs(gestureState.dx) &&
          Math.abs(gestureState.dy) > 5;
      },
      onPanResponderMove: (_, gestureState) => {
        // Get current height based on position
        let currentHeight: number;
        switch (panelPosition) {
          case PanelPosition.COLLAPSED:
            currentHeight = collapsedPanelHeight;
            break;
          case PanelPosition.MIDDLE:
            currentHeight = middlePanelHeight;
            break;
          case PanelPosition.EXPANDED:
            currentHeight = expandedPanelHeight;
            break;
        }

        // Calculate new height based on gesture
        let newHeight = currentHeight - gestureState.dy;

        // Constrain height to valid range
        if (newHeight > expandedPanelHeight) newHeight = expandedPanelHeight;
        if (newHeight < collapsedPanelHeight) newHeight = collapsedPanelHeight;

        // Update panel height during drag
        panelHeight.setValue(newHeight);
      },
      onPanResponderRelease: (_, gestureState) => {
        // Detect flick based on velocity
        const isFlickUp = gestureState.vy < -0.5;
        const isFlickDown = gestureState.vy > 0.5;

        if (isFlickUp) {
          moveToNextPosition("up");
        } else if (isFlickDown) {
          moveToNextPosition("down");
        } else {
          // If not a flick, determine position based on current height and direction
          // @ts-ignore
          const currentHeight = panelHeight.__getValue();

          // Determine closest position based on current height
          if (currentHeight < (collapsedPanelHeight + middlePanelHeight) / 2) {
            setPanelPosition(PanelPosition.COLLAPSED);
          } else if (
            currentHeight < (middlePanelHeight + expandedPanelHeight) / 2
          ) {
            setPanelPosition(PanelPosition.MIDDLE);
          } else {
            setPanelPosition(PanelPosition.EXPANDED);
          }
        }
      },
    }),
  ).current;

  // Add custom CSS for marker labels
  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const style = document.createElement("style");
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
    `;
      document.head.appendChild(style);

      return () => {
        document.head.removeChild(style);
      };
    }
  }, []);

  // Add web-specific hover styles
  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const style = document.createElement("style");
      style.textContent = `
      .map-button:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.15);
      }
      `;
      document.head.appendChild(style);

      return () => {
        document.head.removeChild(style);
      };
    }
  }, []);

  // Map type change handler
  const handleMapTypeChange = (type: string) => {
    setMapType(type);
  };

  // Create marker icons without relying on window.google
  const createMarkerIcon = (url: string, anchorX: number, anchorY: number) => {
    if (typeof window !== "undefined" && window.google) {
      return {
        url,
        scaledSize: new window.google.maps.Size(36, 36),
        anchor: new window.google.maps.Point(anchorX, anchorY),
      };
    }
    return null;
  };
  const createBusMarkerIcon = () =>{
    if (typeof window !== "undefined" && window.google) {
      return {
        path: "M8 1a7 7 0 0 0-7 7v3.5c0 1.4.6 2.7 1.7 3.6V17a1 1 0 0 0 1 1h1.1a1 1 0 0 0 1-1v-1h5.4v1a1 1 0 0 0 1 1H13a1 1 0 0 0 1-1v-1.9c1-.9 1.7-2.2 1.7-3.6V8a7 7 0 0 0-7-7zm-5 8a5 5 0 0 1 10 0v3H3V9zm2.5 7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm7 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z",
        fillColor: "#FBBC05", // Yellow color for buses
        fillOpacity: 1,
        strokeWeight: 1,
        strokeColor: "#000000",
        scale: 1.5,
        anchor: new window.google.maps.Point(8, 8),
      };
    }
    return null;
  }
  // Add a new state to track when the user is actively searching
  const [isSearching, setIsSearching] = useState(false);

  // Create a bus stop marker icon
  const createBusStopIcon = () => {
    if (typeof window !== "undefined" && window.google) {
      return {
        path: window.google.maps.SymbolPath.CIRCLE,
        fillColor: "#34A853", // Green color for bus stops
        fillOpacity: 1,
        strokeWeight: 2,
        strokeColor: "#FFFFFF",
        scale: 8,
      };
    }
    return null;
  };
  
  // Create a new component for displaying journey instructions
  const JourneyInstructions: React.FC<{ instructions: JourneyInstruction[] }> = ({ instructions }) => {
    if (instructions.length === 0) {
      return null;
    }
    
    return (
      <View style={styles.journeyInstructionsContainer}>
        {instructions.map((instruction, index) => (
          <View key={index} style={styles.instructionItem}>
            {/* Time */}
            <View style={styles.instructionTimeColumn}>
              <Text style={styles.instructionTime}>{instruction.startTime}</Text>
              {index < instructions.length - 1 && (
                <View style={[
                  styles.instructionTimeLine, 
                  { backgroundColor: instruction.type === 'walk' ? '#4285F4' : instruction.routeName === 'DART' ? '#34A853' : '#FBBC05' }
                ]} />
              )}
            </View>
            
            {/* Icon */}
            <View style={styles.instructionIconColumn}>
              <View style={styles.instructionIconCircle}>
                <Icon 
                  name={instruction.icon as any} 
                  type="font-awesome" 
                  size={14} 
                  color="#FFFFFF" 
                />
              </View>
            </View>
            
            {/* Content */}
            <View style={styles.instructionContentColumn}>
              <Text style={styles.instructionLocation}>{instruction.startLocation}</Text>
              
              <View style={styles.instructionDetails}>
                {instruction.type === 'walk' ? (
                  <>
                    <Text style={styles.instructionType}>Walk</Text>
                    <Icon name="chevron-down" type="font-awesome" size={12} color="#5f6368" style={styles.instructionExpandIcon} />
                    <Text style={styles.instructionSubtext}>{instruction.duration}, {instruction.distance}</Text>
                  </>
                ) : (
                  <>
                    {instruction.routeName && (
                      <View style={[
                        styles.routeNameBadge, 
                        { backgroundColor: instruction.routeName === 'DART' ? '#34A853' : '#FBBC05' }
                      ]}>
                        <Text style={styles.routeNameText}>{instruction.routeName}</Text>
                      </View>
                    )}
                    <Text style={styles.instructionType}>{instruction.endLocation}</Text>
                    <Icon name="chevron-down" type="font-awesome" size={12} color="#5f6368" style={styles.instructionExpandIcon} />
                    <Text style={styles.instructionSubtext}>
                      {instruction.duration} ({instruction.stopCount} stops) · Stop ID: {instruction.stopId}
                    </Text>
                  </>
                )}
              </View>
              
              {index === instructions.length - 1 && (
                <>
                  <View style={styles.instructionSeparator} />
                  <Text style={styles.instructionLocation}>{instruction.endLocation}</Text>
                </>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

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
          <Icon
            name="bus"
            type="font-awesome"
            size={16}
            color="#5f6368"
            style={styles.icon}
          />
          <Text style={styles.buttonText}>
            {isDesktopView ? "Bus Stops" : "Bus"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.buttonMargin]}
          activeOpacity={0.8}
          onPress={handleLuasPress}
          {...(Platform.OS === "web" ? { className: "map-button" } : {})}
        >
          <Icon
            name="train"
            type="font-awesome"
            size={16}
            color="#5f6368"
            style={styles.icon}
          />
          <Text style={styles.buttonText}>
            {isDesktopView ? "Luas Stops" : "Luas"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.buttonMargin]}
          activeOpacity={0.8}
          onPress={handleDartPress}
          {...(Platform.OS === "web" ? { className: "map-button" } : {})}
        >
          <Icon
            name="subway"
            type="font-awesome"
            size={16}
            color="#5f6368"
            style={styles.icon}
          />
          <Text style={styles.buttonText}>
            {isDesktopView ? "Dart Stops" : "Dart"}
          </Text>
        </TouchableOpacity>
      </>
    );

    // If searching and a button is clicked, only show that button
    if (hasSearched && clickedButton) {
      if (clickedButton === "bus") {
        return (
          <View
            style={isDesktopView
              ? styles.topButtonContainer
              : styles.topButtonContainerMobile}
          >
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handleBusPress}
              {...(Platform.OS === "web" ? { className: "map-button" } : {})}
            >
              <Icon
                name="bus"
                type="font-awesome"
                size={16}
                color="#5f6368"
                style={styles.icon}
              />
              <Text style={styles.buttonText}>
                {isDesktopView ? "Bus Stops" : "Bus"}
              </Text>
            </TouchableOpacity>
          </View>
        );
      } else if (clickedButton === "luas") {
        return (
          <View
            style={isDesktopView
              ? styles.topButtonContainer
              : styles.topButtonContainerMobile}
          >
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handleLuasPress}
              {...(Platform.OS === "web" ? { className: "map-button" } : {})}
            >
              <Icon
                name="train"
                type="font-awesome"
                size={16}
                color="#5f6368"
                style={styles.icon}
              />
              <Text style={styles.buttonText}>
                {isDesktopView ? "Luas Stops" : "Luas"}
              </Text>
            </TouchableOpacity>
          </View>
        );
      } else if (clickedButton === "dart") {
        return (
          <View
            style={isDesktopView
              ? styles.topButtonContainer
              : styles.topButtonContainerMobile}
          >
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handleDartPress}
              {...(Platform.OS === "web" ? { className: "map-button" } : {})}
            >
              <Icon
                name="subway"
                type="font-awesome"
                size={16}
                color="#5f6368"
                style={styles.icon}
              />
              <Text style={styles.buttonText}>
                {isDesktopView ? "Dart Stops" : "Dart"}
              </Text>
            </TouchableOpacity>
          </View>
        );
      }
    }

    // If searching, show buttons at the top
    if (hasSearched) {
      return (
        <View
          style={isDesktopView
            ? styles.topButtonContainer
            : styles.topButtonContainerMobile}
        >
          {buttonsContent}
        </View>
      );
    }

    // If not searching, show buttons at the bottom
    return (
      <View
        style={isDesktopView
          ? styles.buttonContainer
          : styles.buttonContainerMobile}
      >
        {buttonsContent}
      </View>
    );
  };

  // Create a function to get marker icon based on instruction type
  const getInstructionMarkerIcon = (marker: InstructionMarker) => {
    if (marker.isStart) {
      return createCircleMarker("#4285F4", 0.8); // Blue for start
    } else if (marker.isEnd) {
      return createCircleMarker("#DB4437", 0.8); // Red for end
    } else if (marker.instruction.includes("Turn")) {
      return createCircleMarker("#FBBC05", 0.6); // Yellow for turns
    } else {
      return createCircleMarker("#34A853", 0.6); // Green for other instructions
    }
  };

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
            {currentLocation && (
              <Marker
                position={currentLocation.intoLatLng()}
                // @ts-ignore
                icon={createCircleMarker("#4285F4", 1.2)}
              />
            )}

            {/* Render walking routes as dotted blue lines */}
            {walkingRoutes.map((route, index) => (
              <Polyline
                key={`walking-${index}`}
                path={route.map((c) => c.intoLatLng())}
                options={createPath("dotted", "#FC6FDB", 6)}
              />
            ))}

            {/* Render DART routes as solid green lines */}
            {dartRoutes.map((route, index) => (
              <Polyline
                key={`dart-${index}`}
                path={route.map((c) => c.intoLatLng())}
                options={createPath("solid", "#3df56e", 6)}
              />
            ))}

            {/* Render Luas routes as solid blue lines */}
            {luasRoutes.map((route, index) => (
              <Polyline
                key={`luas-${index}`}
                path={route.map((c) => c.intoLatLng())}
                options={createPath("solid", "#74CA76", 6)}
              />
            ))}

            {/* Render Bus routes as solid yellow lines */}
            {busRoutes.map((route, index) => (
              <Polyline
                key={`bus-${index}`}
                path={route.map((c) => c.intoLatLng())}
                options={createPath("solid", "#FBBC05", 6)}
              />
            ))}

            {/* Render other transit routes as solid purple lines */}
            {otherTransitRoutes.map((route, index) => (
              <Polyline
                key={`other-${index}`}
                path={route.map((c) => c.intoLatLng())}
                options={createPath("solid", "#9C27B0", 6)}
              />
            ))}

            {/* Render instruction markers */}
            {instructionMarkers.map((marker, index) => (
              <Marker
                key={`instruction-${index}`}
                position={marker.position.intoLatLng()}
                // @ts-ignore
                icon={getInstructionMarkerIcon(marker)}
                title={`${marker.instruction}${
                  marker.streetName ? ` onto ${marker.streetName}` : ""
                }`}
              />
            ))}

            {/* Render stop markers */}
            {stopMarkers.map((marker, index) => (
              <Marker
                key={`stop-${index}`}
                position={marker.position.intoLatLng()}
                // @ts-ignore
                icon={createStopMarkerIcon()}
                title={`${marker.name} (${marker.time})`}
              />
            ))}
            {/* Render Live Bus markers */}
          {liveBuses.map((bus, index) => (
            <Marker
               key={`bus-${index}`}
              position={{ lat: bus.lat, lng: bus.lon }}
              // @ts-ignore
              icon={createBusMarkerIcon()}
              title={`${bus.name} - Last updated: ${new Date(bus.timestamp * 1000).toLocaleTimeString()}`}
            />
          ))}
          </GoogleMap>
        </LoadScript>
        {/* Map Type Toggle */}
        <MapTypeToggle
          mapType={mapType}
          onMapTypeChange={handleMapTypeChange}
        />

        {/* External search input for desktop positioned to the left with 35% width and margin */}
        <View style={styles.searchContainerDesktop}>
          {hasSearched && renderTransportButtons(true)}
          {!hasSearched
            ? (
              <RouteInput
                onPlaceSelected={handlePlaceSelected}
                onSearchStateChange={setIsSearching}
              />
            )
            : (
              <RouteInput
                startAddress="Your Current Location"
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
    );
  }

  // Update the mobile render to use the new button positioning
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
          {currentLocation && (
            <Marker
              position={currentLocation.intoLatLng()}
              // @ts-ignore
              icon={createCircleMarker("#4285F4", 1.2)}
            />
          )}

          {/* Render walking routes as dotted blue lines */}
          {walkingRoutes.map((route, index) => (
            <Polyline
              key={`walking-${index}`}
              path={route.map((c) => c.intoLatLng())}
              options={createPath("dotted", "#FC6FDB", 6)}
            />
          ))}

          {/* Render DART routes as solid green lines */}
          {dartRoutes.map((route, index) => (
            <Polyline
              key={`dart-${index}`}
              path={route.map((c) => c.intoLatLng())}
              options={createPath("solid", "#3df56e", 6)}
              //34A853
            />
          ))}

          {/* Render Luas routes as solid blue lines */}
          {luasRoutes.map((route, index) => (
            <Polyline
              key={`luas-${index}`}
              path={route.map((c) => c.intoLatLng())}
              options={createPath("solid", "#74CA76", 6)}
            />
          ))}

          {/* Render Bus routes as solid yellow lines */}
          {busRoutes.map((route, index) => (
            <Polyline
              key={`bus-${index}`}
              path={route.map((c) => c.intoLatLng())}
              options={createPath("solid", "#FBBC05", 6)}
            />
          ))}

          {/* Render other transit routes as solid purple lines */}
          {otherTransitRoutes.map((route, index) => (
            <Polyline
              key={`other-${index}`}
              path={route.map((c) => c.intoLatLng())}
              options={createPath("solid", "#9C27B0", 6)}
            />
          ))}

          {/* Render instruction markers */}
          {instructionMarkers.map((marker, index) => (
            <Marker
              key={`instruction-${index}`}
              position={marker.position.intoLatLng()}
              // @ts-ignore
              icon={getInstructionMarkerIcon(marker)}
              title={`${marker.instruction}${
                marker.streetName ? ` onto ${marker.streetName}` : ""
              }`}
            />
          ))}

          {/* Render stop markers */}
          {stopMarkers.map((marker, index) => (
            <Marker
              key={`stop-${index}`}
              position={marker.position.intoLatLng()}
              // @ts-ignore
              icon={createStopMarkerIcon()}
              title={`${marker.name} (${marker.time})`}
            />
          ))}
          {/* Render Live Bus markers */}
          {liveBuses.map((bus, index) => (
            <Marker
               key={`bus-${index}`}
              position={{ lat: bus.lat, lng: bus.lon }}
              // @ts-ignore
              icon={createBusMarkerIcon()}
              title={`${bus.name} - Last updated: ${new Date(bus.timestamp * 1000).toLocaleTimeString()}`}
            />
          ))}
        </GoogleMap>
      </LoadScript>
      {/* Map Type Toggle */}
      <MapTypeToggle mapType={mapType} onMapTypeChange={handleMapTypeChange} />

      {/* External search input overlay for mobile */}
      <View style={styles.searchContainerMobile}>
        {hasSearched && renderTransportButtons(false)}
        {!hasSearched
          ? (
            <RouteInput
              onPlaceSelected={handlePlaceSelected}
              onSearchStateChange={setIsSearching}
            />
          )
          : (
            <RouteInput
              startAddress="Your Current Location"
              endAddress={searchedLocation}
              onStartPress={() => handleResetSearch()}
              onEndPress={() => console.log("End location pressed")}
              onSwapPress={handleSwapLocations}
            />
          )}
        {!hasSearched && renderTransportButtons(false)}
        {/* Add journey instructions below search bar when route is displayed */}
        {hasSearched && journeyInstructions.length > 0 && (
          <JourneyInstructions instructions={journeyInstructions} />
        )}
      </View>
      <View style={styles.overlayContainer} pointerEvents="none">
      {hasSearched && journeyInstructions.length > 0 ? (
        // Show journey instructions when route is displayed
        <View style={styles.mobileJourneyInstructions} pointerEvents="auto">
          <View style={styles.dragHandleContainer}>
            <View style={styles.dragHandle} />
          </View>
          <JourneyInstructions instructions={journeyInstructions} />
        </View>
      ) : (
        // Show history panel when no route is displayed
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
      )}
    </View>
    </SafeAreaView>
  );
};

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
  journeyInstructionsContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      },
    }),
  },
  instructionItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  instructionTimeColumn: {
    width: 60,
    alignItems: 'center',
    position: 'relative',
  },
  instructionTime: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#202124',
  },
  instructionTimeLine: {
    position: 'absolute',
    top: 24,
    bottom: -8,
    width: 2,
  },
  instructionIconColumn: {
    width: 30,
    alignItems: 'center',
    marginRight: 10,
  },
  instructionIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#5f6368',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionContentColumn: {
    flex: 1,
  },
  instructionLocation: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#202124',
    marginBottom: 4,
  },
  instructionDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  instructionType: {
    fontSize: 14,
    color: '#5f6368',
    marginRight: 4,
  },
  instructionExpandIcon: {
    marginRight: 4,
  },
  instructionSubtext: {
    fontSize: 14,
    color: '#5f6368',
  },
  instructionSeparator: {
    height: 1,
    backgroundColor: '#e8eaed',
    marginVertical: 8,
  },
  routeNameBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  routeNameText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  desktopJourneyInstructions: {
    width: '35%',
    marginLeft: 20,
  },
  mobileJourneyInstructions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '60%',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderColor: '#ddd',
    overflow: 'hidden',
  },
});

// Create a stop marker icon
const createStopMarkerIcon = () => {
  if (typeof window !== "undefined" && window.google) {
    return {
      path: window.google.maps.SymbolPath.CIRCLE,
      fillColor: "#4191B0", // Green color for stops
      fillOpacity: 1,
      strokeWeight: 2,
      strokeColor: "#FFFFFF",
      scale: 8,
    };
  }
  return null;
};

export default Route;
