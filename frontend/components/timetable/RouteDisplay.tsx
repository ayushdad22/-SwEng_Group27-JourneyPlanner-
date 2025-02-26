import { routeToScreen } from "expo-router/build/useScreens";
import { ThemedView } from "../ThemedView";
import { Stop, Timetable } from "./TimetableDisplay";
import React from "react";
import { ThemedText } from "../ThemedText";

export function RouteDisplay({ route }) {
    if (!route) return <ThemedText>No route selected</ThemedText>
    return (
        <ThemedView className="flex-col gap-2">
            {route.stop_time_updates.map((stop, index) => formatStop(stop, index))}
        </ThemedView>
    )

}

const formatStop = (stop, index: number) => {
    return (
        <ThemedView className="flex-row gap-2 p-2" style={{
            minHeight: 32, borderRadius: 8, borderColor: 'lightgrey', borderWidth: 1,
            shadowColor: "#000",
            shadowOffset: {
                width: 0,
                height: 1,
            },
            shadowOpacity: 0.25,
            shadowRadius: 1,
            elevation: 5,
        }}>
            <ThemedText style={{}}>{stop.common_name} <ThemedText style={{ fontSize: 12, color: 'grey' }}>{stop.stop_number}</ThemedText></ThemedText>
            <ThemedText style={{ flexGrow: 1, textAlign: 'right' }}>{stop.arrival_time}</ThemedText>
        </ThemedView>

    )
}
