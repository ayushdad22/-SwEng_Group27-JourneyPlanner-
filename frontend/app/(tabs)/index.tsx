import React from "react";
import { Image, Platform, StyleSheet, Text, View } from "react-native";
import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Collapsible } from '@/components/Collapsible';
import SpinningGlobe from "@/components/GlobeAnimation";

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
          source={require("@/assets/images/LOGONB.png")} 
          style={styles.logoImage} 
        />
        <ThemedText type="title" style={styles.titleText}> Real Time Transport App</ThemedText>
      </ThemedView>
      
      <SpinningGlobe width={300} height={100} />
      
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">About the Project</ThemedText>
        <Collapsible title="Aim of the App">
          <ThemedText>
            We have been tasked by Amazon to create an app to implement real-time {"\n"}
            transport timetables and a journey planner. {"\n"}
            So we did just that!{"\n"}
            {"\n"}
            By using Move Wise you can effectively and effciently plan your journey. {"\n"}
            Simply input your destination and let Move Wise do the work for you! {"\n"}
            For daily use favourite your stops and access the time tables on the go! {"\n"}
          </ThemedText>
        </Collapsible>
        <Collapsible title="Future Goals">
          <ThemedText>
            In the future we aim to implement even more travel options! {"\n"}
            {"\n"}
            As sustianablity is one of our core conecpts we aim to make {"\n"}
            this project more eco-friendly. Hopefully by adding more travel {"\n"}
            options we can encourage the use of public transport.{"\n"}

            Another one of our goals is to fully implement mobile functionanlty {"\n"}
            while our app is available for Android users we want to imclude everyone.
          </ThemedText>
        </Collapsible>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Meet the team</ThemedText>
        <Collapsible title="Team Leader">
          <ThemedText>Darryl Boggins - 3rd Year {"\n"}
            As our project lead there is no wonder he has great management skills, {"\n"}
            always ensuring our deadlines were. He also helped to implement {"\n"}
            endpoints for the backend.
            </ThemedText>
        </Collapsible>
        <Collapsible title="Social Media">
          <ThemedText>Hanna Gorynska - 3rd Year {"\n"}
            A social media content lead and a frontend developer {"\n"}
            on the side. Her creativity allowed us to feature in the tcdsweng {"\n"}
            linnked in page a few times.
          </ThemedText>
        </Collapsible>
        <Collapsible title="Backend Team">
          <ThemedText>Flynn Clyne - 3rd Year {"\n"}
            As our Backend Lead, he worked on our timetable endpoints {"\n"}
            and the route tracking for our map page.
          </ThemedText>
          <ThemedText> {"\n"}</ThemedText>
          <ThemedText>Luke Bailey - 2nd Year {"\n"}
            He created our developend environemnt, and is the go to person {"\n"}
            when anything is broken. He had deployed our application so everyone {"\n"}
            can access it.
          </ThemedText>
        </Collapsible>
        <Collapsible title="Frontend">
          <ThemedText>Yinghao (Louis) Wang - 3rd Year {"\n"}
            He is our frontend lead, he has helped the team and ensured {"\n"}
            smooth progress during the development stages.
          </ThemedText>
          <ThemedText> {"\n"}</ThemedText>
          <ThemedText>Ayush Priyadarshi - 2nd Year {"\n"}
            He created our map page, his page allows for clean and quick {"\n"}
            searches with a user friendly UI.  
          </ThemedText>
          <ThemedText> {"\n"}</ThemedText>
          <ThemedText>Sam Walsh - 2nd Year {"\n"}
            He made the timetable page, alloowing users to favourite their {"\n"}
            most used bus routes. 
          </ThemedText>
          <ThemedText> {"\n"}</ThemedText>
          <ThemedText>Zara Flanagan - 2nd Year {"\n"}
            She along with Hanna created the About us page. She also helped Ayush {"\n"}
            with showing the public transport stops on the map. 
          </ThemedText>
        </Collapsible>
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Mentors</ThemedText>
        <Collapsible title="Amazon">
          <ThemedText>Andrew Butterly</ThemedText>
          <ThemedText>Kaushal Kumar</ThemedText>
          <ThemedText> {"\n"}</ThemedText>
          <ThemedText> 
            Our amazing mentors helped us greatly during this project, {"\n"}
            always giving us real-world advice along with lots of industry {"\n"}
            jargon!{"\n"}
            {"\n"}
            Without them our project would not look like what it does today. 
          </ThemedText>
        </Collapsible>
        <Collapsible title="Demonstrator">
          <ThemedText>Hriday Sanghvi {"\n"}
            Our demontrator was always there for us if we had any questions {"\n"}
            had any questions during the project.{"\n"}
            {"\n"}
            Thank you for all your help Hriday!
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
  headerImage: {
    width: "100%", 
    height: 200,  
  },
  greenLine: {
    height: 4,      
    backgroundColor: "#8cea51",  
    width: "100%",  
    marginVertical: 10, 
  },
  logoImage: {
    width: 60, 
    height: 60, 
    resizeMode: 'contain', 
  },
  
});
