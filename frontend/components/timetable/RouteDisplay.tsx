import { ThemedView } from "../ThemedView";
import React from "react";
import { ThemedText } from "../ThemedText";
import { Stop, Timetable } from "./TimetableDisplay";
import { Circle, View, SizableText, Text } from "tamagui";

export function RouteDisplay({ route }: { route: Timetable }) {
    if (!route) return <ThemedText>No route selected</ThemedText>
    return (
        <ThemedView className="flex-col gap-2">
            {route.stops.map((stop, index) => formatStop(stop, index, route.stops.length))}
        </ThemedView>
    )

}

const formatStop = (stop: Stop, index: number, length: number) => {
    console.log(index)
    return (
        <ThemedView key={stop.id} className="flex-row gap-2 p-2" style={{
            height: 48, alignItems: 'center', borderColor: 'black', borderWidth: 0
        }}>
            <View style={{ position: "relative", left: 17, height: 60, borderColor: 'darkslategrey', borderWidth: 1, top: index == 0 ? 25 : '', bottom: index == length - 1 ? 25 : '' }}></View>
            <View>
                <Circle size={16} backgroundColor={'darkslategrey'}></Circle>
            </View>
            <SizableText fontWeight="500" style={{ fontSize: 18 }} >{stop.name}</SizableText>
            {/* <ThemedText style={{ fontFamily: 'monospace', fontSize: 12 }}>{stop.relationship.toUpperCase()}</ThemedText> */}
            <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
                <SizableText style={{ flexGrow: 1, textAlign: 'right', fontSize: 18, fontFamily: 'monospace' }}>
                    {stop.expectedTime.toLocaleTimeString().slice(0, 5)}
                    <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>
                        {stop.delay < 0 ? ' -' : ' +'}{Math.abs(stop.delay)}
                    </Text>
                </SizableText>
            </View>
        </ThemedView>

    )
}
