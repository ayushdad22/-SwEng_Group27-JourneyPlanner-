import { routeToScreen } from "expo-router/build/useScreens";
import { ThemedView } from "../ThemedView";
import { Stop, Timetable } from "./TimetableDisplay";
import React from "react";
import { ThemedText } from "../ThemedText";

export function RouteDisplay({ route }: { route: Timetable }) {
    if (!route) return <ThemedText>No route selected</ThemedText>
    return (
        <ThemedView className="flex-col gap-2">
            {route.stops.map((stop, index) => formatStop(stop, index))}
        </ThemedView>
    )
    
}

const formatStop = (stop: Stop, index: number) => {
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
            <ThemedText style={{}}>{stop.name} <ThemedText style={{ fontSize: 12, color: 'grey' }}>{stop.stopNo ? `(Stop ${stop.stopNo})` : ''}</ThemedText></ThemedText>
            <ThemedText style={{ flexGrow: 1, textAlign: 'right' }}>{stop.boardingAt}</ThemedText>
        </ThemedView>

    )
}
