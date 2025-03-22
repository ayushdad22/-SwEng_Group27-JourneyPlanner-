import React from "react"
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native"
import { MapPin, Circle, MoreVertical } from "lucide-react"
import GooglePlacesInput from "./GoogleMapSearch"

interface RouteInputProps {
  startAddress?: string
  endAddress?: string
  onStartPress?: () => void
  onEndPress?: () => void
  onSwapPress?: () => void
  onPlaceSelected?: (lat: number, lng: number, placeName?: string) => void
  onSearchStateChange?: (isSearching: boolean) => void
}

const RouteInput: React.FC<RouteInputProps> = ({
  startAddress = "Trinity College Dublin, College Green, Du",
  endAddress = "Trinity College Dublin, College Green, Du",
  onStartPress,
  onEndPress,
  onSwapPress,
  onPlaceSelected,
  onSearchStateChange,
}) => {
  // If onPlaceSelected is provided, show the search input instead
  if (onPlaceSelected) {
    return <GooglePlacesInput onPlaceSelected={onPlaceSelected} onSearchStateChange={onSearchStateChange} />
  }

  // Otherwise show the route input
  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        {/* Start Location */}
        <TouchableOpacity style={styles.inputRow} onPress={onStartPress} activeOpacity={0.7}>
          <Circle size={20} color="#5f6368" style={styles.icon} />
          <Text style={styles.inputText} numberOfLines={1}>
            {startAddress}
          </Text>
          <MoreVertical size={20} color="#5f6368" style={styles.moreIcon} />
        </TouchableOpacity>

        <View style={styles.separator} />

        {/* End Location */}
        <TouchableOpacity style={styles.inputRow} onPress={onEndPress} activeOpacity={0.7}>
          <MapPin size={20} color="#5f6368" style={styles.icon} />
          <Text style={styles.inputText} numberOfLines={1}>
            {endAddress}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Swap Button */}
      <TouchableOpacity style={styles.swapButton} onPress={onSwapPress} activeOpacity={0.7}>
        <View style={styles.swapIcon}>
          <Text style={styles.swapArrow}>↑↓</Text>
        </View>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 8,
    margin: 16,
    zIndex: 50, // Add this to ensure proper layering
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      },
    }),
  },
  inputContainer: {
    flex: 1,
    padding: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  icon: {
    marginRight: 12,
  },
  moreIcon: {
    marginLeft: "auto",
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: "#202124",
  },
  separator: {
    height: 1,
    backgroundColor: "#E8EAED",
    marginVertical: 4,
    marginLeft: 32,
  },
  swapButton: {
    padding: 8,
    marginRight: 8,
  },
  swapIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F3F4",
    justifyContent: "center",
    alignItems: "center",
    ...(Platform.OS === "web"
      ? {
          cursor: "pointer",
          transition: "background-color 0.2s ease",
          ":hover": {
            backgroundColor: "#E8EAED",
          },
        }
      : {}),
  },
  swapArrow: {
    fontSize: 16,
    color: "#5f6368",
  },
})

export default RouteInput
