import React, { SetStateAction } from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";
import { Button, Card, Separator, XStack } from "tamagui";
import { Route } from "./BoxOfRoutes";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

export function TimetableDisplay({ route, setRoute }: { route: Route, setRoute: Function }) {

    return (
        <ThemedView className="p-2">
            <ThemedText>
                Do some api call to find the route's timetable
            </ThemedText>
            <Button style={{ width: 100 }} onPress={() => setRoute(null)}>Go Back</Button>
            <ThemedView className="flex-row" style={{ width: '100%', justifyContent: 'space-between' }}>
                <MaterialCommunityIcons name="chevron-left" size={32} color={'white'} id='0'/>
                <MaterialCommunityIcons name="chevron-double-left" size={32} color={'white'} id='1'/>
                <MaterialCommunityIcons name="chevron-double-right" size={32} color={'white'} id='2'/>
                <MaterialCommunityIcons name="chevron-right" size={32} color={'white'} id='3'/>
            </ThemedView>
        </ThemedView>
    )
}
