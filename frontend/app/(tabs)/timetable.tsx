import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { BoxOfRoutes, Route } from "@/components/timetable/BoxOfRoutes";
import { TextInput } from "react-native";
import { Separator } from "tamagui";

import React = require("react");
import { useState } from "react";
import { useColorScheme } from "@/hooks/useColorScheme";
import { TimetableDisplay } from "@/components/timetable/TimetableDisplay";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TimeTable() {
    const [route, setRoute] = useState(null);
    const [search, setSearch] = useState('');

    if (search !== '') {
        console.log(search);
        // Hit the api with the stop code and return the results
    }

    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';


    return (

        <SafeAreaView className="flex-1">
        <>
            {route ?
                <TimetableDisplay route={route} setRoute={setRoute} />
                :
                <ThemedView className="flex-col p-2">
                    <ThemedView className="flex">
                        <ThemedView className="flex-row gap-2">
                            <TextInput className="grow shadow h-10 rounded-full p-4" placeholder="Search for a route" onSubmitEditing={(event) => {setSearch(event.nativeEvent.text)}}></TextInput>
                        </ThemedView>
                        <Separator className='mt-2'/>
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