import React from "react";
import { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import { FontAwesome } from "@expo/vector-icons";
import API_URL from "@/constants/API_URL";

// Update the interface to include the onSearchStateChange prop
export interface GooglePlacesInputProps {
  onPlaceSelected: (lat: number, lng: number, placeName?: string) => void;
  onSearchStateChange?: (isSearching: boolean) => void;
}

// Add logic to detect when search is active
const GooglePlacesInput: React.FC<GooglePlacesInputProps> = (
  { onPlaceSelected, onSearchStateChange },
) => {
  // Add this to handle search state changes
  const handleFocus = () => {
    if (onSearchStateChange) onSearchStateChange(true);
  };

  const handleBlur = () => {
    if (onSearchStateChange) onSearchStateChange(false);
  };

  // Add hover styles for web platform
  useEffect(() => {
    if (Platform.OS === "web") {
      // Create a style element if it doesn't exist
      if (!document.getElementById("google-places-hover-style")) {
        const style = document.createElement("style");
        style.id = "google-places-hover-style";
        style.innerHTML = `
          .pac-container {
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            border: none;
            margin-top: 5px;
            padding: 8px 0;
          }
          .pac-item {
            padding: 8px 16px;
            cursor: pointer;
            position: relative;
            border-top: none;
          }
          .pac-item:hover {
            background-color: #f0f0f0;
          }
          .pac-item-selected {
            background-color: #f0f0f0;
          }
          .pac-icon {
            margin-top: 3px;
          }
          .pac-item-query {
            font-size: 14px;
            padding-right: 5px;
          }
          .pac-matched {
            font-weight: bold;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Add these props to the GooglePlacesAutocomplete component
  return (
    <View style={styles.searchWrapper}>
      <FontAwesome
        name="search"
        size={20}
        color="black"
        style={styles.searchIcon}
      />
      <GooglePlacesAutocomplete
        placeholder="Search"
        fetchDetails={true}
        onPress={(data, details = null) => {
          if (details?.geometry?.location) {
            const { lat, lng } = details.geometry.location;
            onPlaceSelected(
              lat,
              lng,
              data.description || details.formatted_address,
            );
            if (onSearchStateChange) onSearchStateChange(false);
          }
        }}
        onFail={() => {
          if (onSearchStateChange) onSearchStateChange(false);
        }}
        textInputProps={{
          onFocus: handleFocus,
          onBlur: handleBlur,
          // Add a small delay to prevent flickering when selecting an item
          onEndEditing: () =>
            setTimeout(() => {
              if (onSearchStateChange) onSearchStateChange(false);
            }, 200),
        }}
        query={{
          key: "AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU",
          language: "en",
        }}
        requestUrl={{
          useOnPlatform: "web",
          url: `${API_URL}/api/maps`,
        }}
        enablePoweredByContainer={false}
        styles={{
          container: styles.placesContainer,
          textInputContainer: styles.textInputContainer,
          textInput: styles.textInput,
          listView: styles.listView,
          description: styles.description,
          row: styles.row,
          separator: styles.separator,
          poweredContainer: styles.poweredContainer,
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  searchWrapper: {
    marginHorizontal: 12,
    marginVertical: 6,
    borderRadius: 30,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
      },
    }),
    position: "relative",
  },
  searchIcon: {
    position: "absolute",
    top: 20,
    left: 16,
    zIndex: 1,
  },
  placesContainer: {
    flex: 0,
  },
  textInputContainer: {
    backgroundColor: "#fff",
    paddingLeft: 40,
    paddingRight: 16,
    paddingVertical: 8,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  textInput: {
    height: 40,
    color: "black",
    fontSize: 16,
    ...(Platform.OS === "web"
      ? { outlineWidth: 0, outlineColor: "transparent" }
      : {}),
  },
  listView: {
    backgroundColor: "#fff",
    margin: 0,
    padding: 0,
    marginBottom: 10,
    borderRadius: 8,
    zIndex: 999, // Add this to ensure it appears on top
    ...Platform.select({
      web: {
        boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
      },
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  row: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    borderRadius: 8,
    margin: 2,
  },
  description: {
    fontFamily: "Arial",
    fontSize: 14,
    color: "black",
  },
  separator: {
    height: 1,
    backgroundColor: "#f0f0f0",
  },
  poweredContainer: {
    display: "none",
  },
});

export default GooglePlacesInput;
