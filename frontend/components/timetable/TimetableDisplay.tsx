import React, { SetStateAction } from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";
import { Button, Card, Separator, XStack } from "tamagui";
import { Route } from "./BoxOfRoutes";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useColorScheme } from "@/hooks/useColorScheme";

export function TimetableDisplay({ route, setRoute }: { route: Route, setRoute: Function }) {

    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';

    return (
        <ThemedView className="p-2">
            <ThemedText>
                Do some api call to find the route's timetable
            </ThemedText>
            <Button style={{ width: 100 }} onPress={() => setRoute(null)}>Go Back</Button>
            <ThemedView className="flex-row" style={{ width: '100%', justifyContent: 'space-between' }}>
                <MaterialCommunityIcons name="chevron-double-left" size={32} color={color} id='pp' />
                <MaterialCommunityIcons name="chevron-left" size={32} color={color} id='p' />
                <MaterialCommunityIcons name="chevron-right" size={32} color={color} id='f' />
                <MaterialCommunityIcons name="chevron-double-right" size={32} color={color} id='ff' />

            </ThemedView>
        </ThemedView>
    )
}
