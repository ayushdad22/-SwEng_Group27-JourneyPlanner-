import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { BoxOfRoutes, Route } from "@/components/timetable/BoxOfRoutes";
import { TextInput } from "react-native";
import { Separator } from "tamagui";

import React from "react";
import { useState } from "react";
import { useColorScheme } from "@/hooks/useColorScheme";
import { TimetableDisplay } from "@/components/timetable/TimetableDisplay";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TimeTable() {
    const [routeNo, setRouteNo] = useState<null|number>(null);
    const [search, setSearch] = useState('');

    const makeSearch = async () => {
        try {
            // const res = await fetch('http://127.0.0.1:8000/api/routes/' + search)
            setRouteNo(4);
            setSearch('')
        } catch (e) {
            console.error(e);
            alert("Unable to fetch route data");
        }

    }
    if (search !== '') makeSearch();


    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';


    return (

        <SafeAreaView className="flex-1">
            <>
                {routeNo ?
                    <TimetableDisplay routeNo={routeNo} setRouteNo={setRouteNo} />
                    :
                    <ThemedView className="flex-col p-2">
                        <ThemedView className="flex">
                            <ThemedView className="flex-row gap-2">
                                <TextInput className="grow shadow h-10 rounded-full p-4" placeholder="Search for a route" onSubmitEditing={(event) => { setSearch(event.nativeEvent.text) }}></TextInput>
                            </ThemedView>
                            <Separator className='mt-2' />
                        </ThemedView>
                        <ThemedView style={{ gap: 2 }}>
                            <BoxOfRoutes setRoute={setRouteNo} routes={dummyData} title={'Favourites'}></BoxOfRoutes>
                            <BoxOfRoutes setRoute={setRouteNo} routes={dummyData2} title={'Recents'}></BoxOfRoutes>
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