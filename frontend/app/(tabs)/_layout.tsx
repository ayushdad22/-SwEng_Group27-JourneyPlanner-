import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { Ionicons } from "@expo/vector-icons"; // Import Ionicons
import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: 'absolute',
          },
          default: {},
        }),
      }}>

      <Tabs.Screen
        name="Route"
        options={{
          title: 'Map',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons size={28} name="map" color={color} />
           ),
        }}
      />

      <Tabs.Screen
        name="timetable"
        options={{
          title: 'Timetable',
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="timetable" size={28} color={color} />,
        }}
      />

      <Tabs.Screen
        name="index"
        options={{
          title: 'About',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons size={28} name="information-outline" color={color} />
          ),
        }}
      />
    
      <Tabs.Screen
        name="GoogleMapSearch"
        options={{
          href: null,
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="timetable" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null,
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="timetable" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="History"
        options={{
          href: null,
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="timetable" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="RouteInput"
        options={{
          href: null,
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="timetable" size={28} color={color} />,
        }}
      />
    </Tabs>
  );
}
