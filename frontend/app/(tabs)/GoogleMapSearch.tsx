
// components/GooglePlacesInput.tsx
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { FontAwesome } from '@expo/vector-icons';

export interface GooglePlacesInputProps {
  onPlaceSelected: (lat: number, lng: number) => void;
}

const GooglePlacesInput: React.FC<GooglePlacesInputProps> = ({ onPlaceSelected }) => {
  return (
    <View style={styles.searchWrapper}>
      <FontAwesome name="search" size={20} color="black" style={styles.searchIcon} />
      <GooglePlacesAutocomplete
        placeholder="Search"
        fetchDetails={true}
        onPress={(data, details = null) => {
          if (details?.geometry?.location) {
            const { lat, lng } = details.geometry.location;
            onPlaceSelected(lat, lng);
          }
        }}
        query={{
          key: 'AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU', 
          language: 'en',
        }}
        requestUrl={{
          useOnPlatform: 'web',
          url: 'https://cors-anywhere.herokuapp.com/https://maps.googleapis.com/maps/api',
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
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
    }),
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    top: 20,
    left: 16,
    zIndex: 1,
  },
  placesContainer: {
    flex: 0,
  },
  textInputContainer: {
    backgroundColor: '#fff',
    paddingLeft: 40,
    paddingRight: 16,
    paddingVertical: 8,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  textInput: {
    height: 40,
    color: 'black',
    fontSize: 16,
    ...(Platform.OS === 'web' ? { outlineWidth: 0, outlineColor: 'transparent' } : {}),
  },
  listView: {
    backgroundColor: '#fff',
    margin: 0,
    padding: 0,
    marginBottom: 10,
  },
  row: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
  },
  description: {
    fontFamily: 'Arial',
    fontSize: 14,
    color: 'black',
  },
  separator: {
    height: 0,
    backgroundColor: 'transparent',
  },
});

export default GooglePlacesInput;
