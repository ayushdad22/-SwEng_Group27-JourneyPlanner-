import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { BoxOfRoutes, Route } from "@/components/timetable/BoxOfRoutes";

import { Button, Input, Separator } from 'tamagui'

import React, { useState } from "react";
import { useColorScheme } from "@/hooks/useColorScheme";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { TimetableDisplay } from "@/components/timetable/TimetableDisplay";
import { SafeAreaView } from "react-native-safe-area-context";


import {Appearance} from 'react-native';

export default function TimeTable() {
    const [route, setRoute] = useState(null);

    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';
    return (

        <SafeAreaView className="flex-1 bg-white">
        <>
            {route ?
                <TimetableDisplay route={route} setRoute={setRoute} />
                :
                <ThemedView className="flex-col p-2">
                    <ThemedView className="flex">
                        <ThemedView className="flex-row gap-2">
                            <Input className="grow" placeholder="Search for a route, stop or location"></Input>
                            <Button onPress={() => alert('This should bring up a map with all the stops for you to select one.')}><MaterialCommunityIcons name="map" onPress={() => alert('This should show you a map where you could tap a bus stop or train station.')} size={28} color={'white'} /></Button>
                        </ThemedView>
                        <Separator className="mt-2"></Separator>
                    </ThemedView>
                    <ThemedView style={{ gap: 2 }}>
                        <BoxOfRoutes setRoute={setRoute} routes={dummyData} title={'Favourites'}></BoxOfRoutes>
                        <BoxOfRoutes setRoute={setRoute} routes={dummyData2} title={'Recents'}></BoxOfRoutes>
                    </ThemedView>
                </ThemedView >

            }
        </>
      </SafeAreaView>
    );
}

const dummyData: Route[] = [
    {
        type: 'bus',
        name: '184',
        start: 'Wicklow Town',
        end: 'Bray Station'
    },
    {
        type: 'dart',
        name: 'DART',
        start: 'Greystones Station',
        end: 'Howth'
    }
]

const dummyData2: Route[] = [
    {
        type: 'luas',
        name: 'Luas',
        start: 'Some place outside of town',
        end: 'With a really really long name'
    },
    {
        type: 'dart',
        name: 'DART',
        start: 'Greystones Station',
        end: 'Howth'
    }
]