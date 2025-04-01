import { Image, Platform, StyleSheet, Text, View } from "react-native";

import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";

import { Collapsible } from '@/components/Collapsible';

import React from "react";

export default function HomeScreen() {
  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: "transparent", dark: "transparent" }}
      headerImage={
        <Image
          source={require("@/assets/images/Map.jpg")}
          style={styles.headerImage}
          resizeMode="cover"
        />
      }
    >
      <View style={styles.greenLine} />     
      <ThemedView style={styles.titleContainer}>
        
        <Image 
          source={require("@/assets/images/ZLogo.png")} 
          style={styles.logoImage} 
        />
        <ThemedText type="title" style={styles.titleText}>Move Wise Final Demo</ThemedText>
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">About the Project</ThemedText>
        <Collapsible title="Aims">
          <ThemedText>
            We have been tasked by Amazon to create an app to implement real time transport timetables 
            and a journey planner.
          </ThemedText>
        </Collapsible>
        <Collapsible title="Features of the website">
        <ThemedText>
            With our website you are able to travel Dublin via public transport. 
          </ThemedText>
          <ThemedText> 
            - On our opening map page, you can create a journey from your current location to your prefereed destination, using buses, trains and darts. 
          </ThemedText>
          <ThemedText>
            - On our timetable section you can look up bus, trains and dart routes, and it shall show you all the stops for that route and what times they will arrive.
             With the timetable page you are able to see the last 10 routes you have searched and to choose favourite routes.
          </ThemedText>
        </Collapsible>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">About the team</ThemedText>
        <Collapsible title="Team Leader">
          <ThemedText>
            Darryl Boggins - 3rd Year
          </ThemedText>
        </Collapsible>
        <Collapsible title="Social Media">
          <ThemedText>
            Hannah Gorynska - 3rd Year
          </ThemedText>
        </Collapsible>
        <Collapsible title="Backend">
          <ThemedText>
            Flynn Clyne - 3rd Year
          </ThemedText>
          <ThemedText>
            Luke Bailey - 2nd Year
          </ThemedText>
        </Collapsible>
        <Collapsible title="Frontend">
          <ThemedText>
           Yinghao (Louis) Wang - 3rd Year
          </ThemedText>
          <ThemedText>
            Ayush Priyadarshi - 2nd Year
          </ThemedText>
          <ThemedText>
            Sam Walsh - 2nd Year
          </ThemedText>
          <ThemedText>
            Zara Flanagan - 2nd Year 
          </ThemedText>
        </Collapsible>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Mentors</ThemedText>
        <Collapsible title="Amazon">
        <ThemedText>
          Andrew Butterly
          </ThemedText>
          <ThemedText>
          Kaushal Kumar
          </ThemedText>
        </Collapsible>
        <Collapsible title="Demonstator">
          <ThemedText>
            Hriday Sanghvi
          </ThemedText>
        </Collapsible>
      </ThemedView>      
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  titleText: {
    fontSize: 32, 
    fontWeight: 'bold', 
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 160, 
    width: 170, 
    position: "absolute",
    bottom: 0,
    left: 0,
  },
  headerImage: {
    width: "100%", 
    height: 200,  
  },
  greenLine: {
    height: 4,      
    backgroundColor: "#8cea51",  
    width: "100%",  
    marginVertical: 8, 
  },
  
  logoImage: {
    width: 60, 
    height: 60, 
    resizeMode: 'contain', 
  },
});
