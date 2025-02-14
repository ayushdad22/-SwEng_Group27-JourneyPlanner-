import React from "react";
import { Platform, View } from "react-native";
import { WebView } from "react-native-webview";

//need to make api key 
const GOOGLE_MAPS_API_KEY = "AIzaSyDPZcm0tLo91Fqt4LOzvofdy8HKYvygyfU";

const initialRegion = {
  latitude: 53.350140,
  longitude: -6.266155,
};


const htmlContent = `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes" />
      <title>Google Map</title>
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
        function initMap() {
          if (!window.google || !window.google.maps) {
            console.error('Google Maps API not loaded.');
            return;
          }
          var center = { lat: ${initialRegion.latitude}, lng: ${initialRegion.longitude} };
          var map = new google.maps.Map(document.getElementById('map'), {
            zoom: 12,
            center: center,
            gestureHandling: 'greedy'
          });
        
          new google.maps.Marker({
            position: center,
            map: map,
          });
          console.log('Google Map initialized successfully.');
        }
  
      
        window.addEventListener('load', function() {
          setTimeout(initMap, 500);
        });
  
        window.onerror = function(message, source, lineno, colno, error) {
          console.error('Error loading Google Maps API:', message);
        };
      </script>
    </head>
    <body>
      <div id="map"></div>
    </body>
  </html>
`;


const Map = () => {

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
        scrollEnabled={true}
      />
    </View>
  );
};

export default Map;
