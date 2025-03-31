import React, { Component, ReactComponentElement, SetStateAction, useEffect, useState } from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";
import { StyleSheet } from "react-native";
import { Button, Separator, Spinner } from "tamagui";
import { Route } from "./BoxOfRoutes";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useColorScheme } from "@/hooks/useColorScheme";
import { ScrollView } from "tamagui";
import { TouchableOpacity } from "react-native";
import { RouteDisplay } from "./RouteDisplay";
import { addRecent, isFav, toggleFav } from "@/app/(tabs)/timetable";
import { getRoute, Timetable } from "@/tools/RouteAPI";
import DateTimePicker from '@react-native-community/datetimepicker';

export function TimetableDisplay({ routeNo, setRouteNo, dir }: { routeNo: string | null, setRouteNo: Function, dir?: number }) {

    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';

    const [timetable, setTimetable] = useState<Timetable>({} as Timetable);
    const [index, setIndex] = useState(0);
    const [direction, setDirection] = useState(dir ? dir : 0);
    const [fav, setFav] = useState(false);

    useEffect(() => {
        (async () => {
            setFav(await isFav(routeNo));
        })();
    }, []);

    useEffect(() => {
        (async () => {
            await getAndSetRoute();
        })();
    }, [direction])

    const getAndSetRoute = async () => {
        try {
            const timetable = await getRoute(routeNo as string, direction);
            console.log('we do a little re rendering')
            if (timetable instanceof Error) throw Error('Error with api')
            setTimetable(timetable);
            console.log(timetable)
            setIndex(findClosest(timetable, new Date()));
            const routeObj = {
                name: routeNo as string,
                type: 'bus',
                start: timetable.source,
                end: timetable.destination,
                id: timetable.id
            }
            addRecent(routeObj as Route)
        } catch (e) {
            console.log(e);
            setRouteNo(null);
        }
    }



    async function toggleFavourite() {
        const routeObj = {
            name: routeNo as string,
            type: 'bus' as Route['type'],
            start: timetable.source,
            end: timetable.destination,
            id: timetable.id
        }
        setFav(await toggleFav(routeObj))
    }



    return (
        <ThemedView style={{ flex: 1, height: '100%', paddingHorizontal: 10, paddingTop: 10, flexDirection: 'column', gap: 10 }}>
            <ThemedView style={styles.topBar}>
                <ThemedText>test</ThemedText>
                <ThemedView className="flex-row gap-2">
                    <Button onPress={() => setRouteNo(null)}><MaterialCommunityIcons name="keyboard-backspace" size={28} /></Button>
                    <ThemedText type="subtitle" style={{ marginTop: 8 }}>Route Timetable</ThemedText>
                </ThemedView>
                <TouchableOpacity style={styles.favourite} onPress={toggleFavourite}>
                    <MaterialCommunityIcons name={fav ? "heart" : "heart-outline"} size={28} color={color} />
                </TouchableOpacity>
            </ThemedView>
            {!timetable ? <></> :
                <ThemedView className="flex-row gap-2" style={{ justifyContent: 'space-between' }} >
                    <ThemedView className="flex-row gap-2">
                        <ThemedView>
                            <ThemedText style={styles.title}>{routeNo}</ThemedText>
                        </ThemedView>
                        <ThemedView>
                            <ThemedText style={styles.title}>{timetable.name}</ThemedText>
                        </ThemedView>
                    </ThemedView>
                    <ThemedView className="flex-row gap-2 justify-end">
                        {/* <MaterialCommunityIcons onPress={() => { }} name="clock-outline" size={32} color={color} /> */}
                        <MaterialCommunityIcons onPress={() => { setDirection(direction === 0 ? 1 : 0) }} name={direction === 0 ? "arrow-right" : 'arrow-left'} size={32} color={color} />
                    </ThemedView>
                </ThemedView>}
            <Separator />
            <ScrollView showsVerticalScrollIndicator={false}>
                {timetable.trips == undefined ?
                    <ThemedView style={{ padding: 128 }}>
                        <Spinner />                   </ThemedView>
                    : <RouteDisplay trip={timetable.trips[index]} />
                }
            </ScrollView>
            <ThemedView className="flex-row" style={{ width: '100%', justifyContent: 'space-between' }}>
                <MaterialCommunityIcons onPress={() => changeTimetable('pp', timetable, index, setIndex)} name="chevron-double-left" size={32} color={color} />
                <MaterialCommunityIcons onPress={() => changeTimetable('p', timetable, index, setIndex)} name="chevron-left" size={32} color={color} />
                <MaterialCommunityIcons onPress={() => changeTimetable('f', timetable, index, setIndex)} name="chevron-right" size={32} color={color} />
                <MaterialCommunityIcons onPress={() => changeTimetable('ff', timetable, index, setIndex)} name="chevron-double-right" size={32} color={color} />
            </ThemedView>
        </ThemedView>
    )
}

const findClosest = (timetable: Timetable, time: Date): number => {
    const trips = timetable.trips;
    let smallestDiff = Infinity;
    let result = 0;
    trips.forEach((trip, index) => {
        const diff = Math.abs(trip.startTime.getTime() - time.getTime());
        if (diff < smallestDiff) {
            smallestDiff = diff;
            result = index;
        }
    })
    return result;
}

const changeTimetable = (direction: 'pp' | 'p' | 'f' | 'ff', timetable: Timetable, index: number, setIndex: Function) => {
    switch (direction) {
        case 'pp':
            setIndex(0);
            break;
        case 'p':
            if (index == 0) break;
            setIndex(index - 1);
            break;
        case 'f':
            if (index == timetable.trips.length - 1) break;
            setIndex(index + 1)
            break;
        case 'ff':
            setIndex(timetable.trips.length - 1)
            break;
    }
}

const styles = StyleSheet.create({
    routeWrapper: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    routeName: {
        flexGrow: 1,
        flex: 1,
        flexDirection: 'row',
        padding: 10,
        gap: 10,
    },
    favourite: {
        flexGrow: 0,
        marginTop: 8
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        minWidth: 50
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    }
})