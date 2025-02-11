import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { BoxOfRoutes, boxOfRoutesProps, Route } from "@/components/timetable/BoxOfRoutes";

import React from "react";

export default function TimeTable() {
    return (
        <ThemedView style={{ flexDirection: 'column' }}>
            <ThemedView style={{ gap: 2 }}>
                <BoxOfRoutes routes={dummyData2} title={'Recents'}></BoxOfRoutes>
                <BoxOfRoutes routes={dummyData} title={'Favourites'}></BoxOfRoutes>
            </ThemedView>
        </ThemedView>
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