import React, { useEffect, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  Text,
} from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { useDebounce } from "use-debounce";

import API_URL from "@/constants/API_URL";

// Update the interface to include the onSearchStateChange prop
export interface GooglePlacesInputProps {
  onPlaceSelected: (lat: number, lng: number, placeName?: string) => void;
  onSearchStateChange?: (isSearching: boolean) => void;
}

type Prediction = {
  description: string;
  place_id: string;
};

type Location = {
  lat: number;
  lng: number;
};

async function autocompletePlace(input: string): Promise<Prediction[]> {
  const res = await fetch(
    `${API_URL}/api/places/autocomplete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input,
      }),
    },
  );

  if (res.ok != true) {
    console.error(`Failed to autocomplete place: ${await res.text()}`);

    return [];
  }


  return await res.json();
}

function ClickablePrediction({ prediction, onPlaceSelected }: { prediction: Prediction, onPlaceSelected: (lat: number, lng: number, placeName?: string) => void }) {
  const selectThisPrediction = () => {
    fetchPlaceLatLon(prediction.place_id)
      .then(coords => {
        onPlaceSelected(coords.lat, coords.lng, prediction.description);
      })
  };

  return <TouchableOpacity style={styles.row} onPress={selectThisPrediction}>
    <Text style={styles.description}>{prediction.description}</Text>
    <View style={styles.separator} />
  </TouchableOpacity>
}

async function fetchPlaceLatLon(place_id: string): Promise<Location> {
  const res = await fetch(
    `${API_URL}/api/places/get_lat_lon`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        place_id,
      }),
    },
  );

  if (res.ok != true) {
    console.error(`Failed to autocomplete place: ${await res.text()}`);

    return {
      lat: 0,
      lng: 0
    };
  }

  return await res.json();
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

  const [inputValue, setInputValue] = useState("");
  const [searchText] = useDebounce(inputValue, 100);

  const [predictions, setPredictions] = useState<Prediction[]>([]);

  useEffect(() => {
    autocompletePlace(searchText)
      .then((autocompleteResults) => {
        setPredictions(autocompleteResults)
      });
  }, [searchText]);

  return (
    <View style={styles.searchWrapper}>
      <FontAwesome
        name="search"
        size={20}
        color="black"
        style={styles.searchIcon}
      />

      <TextInput
        onChangeText={(text) => {
          setInputValue(text);
        }}
        placeholder="Search..."
        style={styles.textInput}
      />

      <FlatList
        style={styles.placesContainer}
        data={predictions}
        keyExtractor={(item: Prediction, _) => item.place_id}
        renderItem={({ item }) => (
          <ClickablePrediction prediction={item} onPlaceSelected={onPlaceSelected} />
        )}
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
    backgroundColor: "#fff",
    paddingLeft: 40,
    paddingRight: 16,
    paddingVertical: 8,
    borderTopWidth: 0,
    borderBottomWidth: 0,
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
    marginTop: 2,
    marginBottom: 2
  },
  poweredContainer: {
    display: "none",
  },
});

export default GooglePlacesInput;
