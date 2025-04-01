// import React, { useEffect, useState } from 'react';
// import { View, ActivityIndicator, Platform } from 'react-native';
// import MapView, { Polyline, Marker } from 'react-native-maps';
// import { WebView } from 'react-native-webview';

// const Stops: React.FC = () => {
//   const [routeInfo, setRouteInfo] = useState<{ route_id: string; route_long_name: string } | null>(null);
//   const [stops, setStops] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const fetchRouteData = async () => {
//       try {
//         // Fetch route information for 39A
//         const routeResponse = await fetch('https://127.0.0.1:8000/api/getRouteInfo?route_id=39A');
//         const routeData = await routeResponse.json();
//         setRouteInfo(routeData);

//         // Fetch all stop locations
//         const stopsResponse = await fetch('https://127.0.0.1:8000/api/getAllStopLocations');
//         const stopsData = await stopsResponse.json();
//         setStops(Object.values(stopsData)); // Convert dictionary to array
//       } catch (error) {
//         console.error('Error fetching data:', error);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchRouteData();
//   }, []);

//   if (loading) {
//     return <ActivityIndicator size="large" color="#0000ff" style={{ flex: 1 }} />;
//   }

//   if (Platform.OS === 'web') {
//     // Generate Google Maps URL with bus stops
//     const googleMapUrl = `https://www.google.com/maps/dir/?api=1&travelmode=bus&waypoints=${stops
//       .map(stop => `${stop.Latitude},${stop.Longitude}`)
//       .join('|')}`;

//     return <WebView source={{ uri: googleMapUrl }} style={{ flex: 1 }} />;
//   }

//   return (
//     <View style={{ flex: 1 }}>
//       <MapView
//         style={{ flex: 1 }}
//         initialRegion={{
//           latitude: stops[0]?.Latitude || 53.349805,
//           longitude: stops[0]?.Longitude || -6.26031,
//           latitudeDelta: 0.1,
//           longitudeDelta: 0.1,
//         }}
//       >
//         {/* Pink bus route polyline */}
//         <Polyline coordinates={stops.map(stop => ({ latitude: stop.Latitude, longitude: stop.Longitude }))} strokeWidth={4} strokeColor="pink" />
        
//         {/* Blue markers for bus stops */}
//         {stops.map((stop, index) => (
//           <Marker
//             key={index}
//             coordinate={{ latitude: stop.Latitude, longitude: stop.Longitude }}
//             title={stop.PlateCode}
//             pinColor="blue"
//           />
//         ))}
//       </MapView>
//     </View>
//   );
// };

// export default Stops;