// components/MyGoogleMap.tsx
import React, { useRef } from 'react';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';

const containerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = { lat: 37.78825, lng: -122.4324 };

export interface MyGoogleMapProps {
  markers: { lat: number; lng: number }[];
  onMapLoad?: (map: google.maps.Map) => void;
}

const MyGoogleMap: React.FC<MyGoogleMapProps> = ({ markers, onMapLoad }) => {
  const mapRef = useRef<google.maps.Map | null>(null);

  const handleMapLoad = (map: google.maps.Map) => {
    mapRef.current = map;
    if (onMapLoad) {
      onMapLoad(map);
    }
  };

  return (
    <LoadScript googleMapsApiKey="AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU" libraries={['places']}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={defaultCenter}
        zoom={12}
        onLoad={handleMapLoad}
      >
        {markers.map((position, index) => (
          <Marker key={index} position={position} />
        ))}
      </GoogleMap>
    </LoadScript>
  );
};

export default MyGoogleMap;
