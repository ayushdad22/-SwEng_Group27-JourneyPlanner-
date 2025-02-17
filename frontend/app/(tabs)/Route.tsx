import React from "react";
import { Platform, View } from "react-native";
import { WebView } from "react-native-webview";

// Replace with your actual Google Maps API key.
const GOOGLE_MAPS_API_KEY = "AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU";

const initialRegion = {
  latitude: 53.35014,
  longitude: -6.266155,
};

const htmlContent = `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes" />
    <title>Route Finder</title>
    <style>
      html, body, #map {
        height: 100vh;
        width: 100vw;
        margin: 0;
        padding: 0;
      }
    </style>
    <script async defer src="https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}"></script>
    <script>
      let map;
      let startMarker = null;
      let goalMarker = null;
      let outerPolyline = null;
      let innerPolyline = null;
      function initMap() {
        if (!window.google || !window.google.maps) {
          console.error("Google Maps API not loaded.");
          return;
        }
        const center = { lat: ${initialRegion.latitude}, lng: ${initialRegion.longitude} };
        map = new google.maps.Map(document.getElementById("map"), {
          zoom: 13,
          center: center,
          gestureHandling: 'greedy'
        });

        // Listen for clicks on the map.
        map.addListener("click", onMapClick);
      }

      function onMapClick(e) {
        // If no start marker, set it.
        if (!startMarker) {
          startMarker = new google.maps.Marker({
            position: e.latLng,
            map: map,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: '#00FF00',  
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: '#FFFFFF'
            }
          });
        }
        // If start is set and no goal marker, set the goal marker and fetch route.
        else if (!goalMarker) {
          goalMarker = new google.maps.Marker({
            position: e.latLng,
            map: map,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: '#FF0000',  
              fillOpacity: 1,
              strokeWeight: 2,
              strokeColor: '#FFFFFF'
            }
          });

          fetchRoute(startMarker.getPosition(), goalMarker.getPosition());
        }
        // If both markers exist, clear them to allow a new selection.
        else {
          if (startMarker) { startMarker.setMap(null); startMarker = null; }
          if (goalMarker) { goalMarker.setMap(null); goalMarker = null; }
          if (routePolyline) { routePolyline.setMap(null); routePolyline = null; }
        }
      }

      function fetchRoute(startPos, goalPos) {
        const start_lat = startPos.lat();
        const start_lon = startPos.lng();
        const goal_lat = goalPos.lat();
        const goal_lon = goalPos.lng();

        // Update the URL to point to your FastAPI backend running on port 8000.
        fetch(\`http://localhost:8000/api/find_path?start_lat=\${start_lat}&start_lon=\${start_lon}&goal_lat=\${goal_lat}&goal_lon=\${goal_lon}\`)
          .then(response => response.json())
          .then(data => {
            if (data.path) {
              const routeCoords = data.path.map(coord => ({ lat: coord[0], lng: coord[1] }));
              drawRoute(routeCoords);

              // Adjust map bounds to fit the route.
              const bounds = new google.maps.LatLngBounds();
              routeCoords.forEach(coord => bounds.extend(coord));
              map.fitBounds(bounds);
            } else {
              console.error("No route found:", data.error);
            }
          })
          .catch(error => console.error("Error fetching route:", error));
      }

      function drawRoute(pathCoords) {
        // Clear existing polylines if they exist.
        if (outerPolyline) {
          outerPolyline.setMap(null);
        }
        if (innerPolyline) {
          innerPolyline.setMap(null);
        }

        // Create the white outline polyline.
        outerPolyline = new google.maps.Polyline({
          path: pathCoords,
          geodesic: true,
          strokeColor: '#FFFFFF', // White outline
          strokeOpacity: 1.0,
          strokeWeight: 16         // Thicker line for the outline
        });
        outerPolyline.setMap(map);

       
        innerPolyline = new google.maps.Polyline({
          path: pathCoords,
          geodesic: true,
          strokeColor: '#0F55FA', // Red inner line
          strokeOpacity: 1.0,
          strokeWeight: 6         // Thinner than the outer line
        });
        innerPolyline.setMap(map);
      }

      window.addEventListener("load", () => {
        setTimeout(initMap, 500);
      });

      window.onerror = function(message, source, lineno, colno, error) {
        console.error("Error loading Google Maps API:", message);
      };
    </script>
  </head>
  <body>
    <div id="map"></div>
  </body>
</html>
`;

const Route = () => {
  if (Platform.OS === "web") {
    return (
      <div
        style={{ height: "100vh", width: "100vw" }}
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <WebView
        originWhitelist={["*"]}
        source={{ html: htmlContent }}
        style={{ flex: 1 }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />
    </View>
  );
};

export default Route;
