import React, { Component, ReactComponentElement, SetStateAction, useEffect, useState } from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";
import { StyleSheet } from "react-native";
import { Button, Separator, Spinner } from "tamagui";
import { Route } from "./BoxOfRoutes";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useColorScheme } from "@/hooks/useColorScheme";
import { ScrollView } from "tamagui";
import { ActivityIndicator, TouchableOpacity } from "react-native";
import { RouteDisplay } from "./RouteDisplay";
import { IconSymbol } from "../ui/IconSymbol";
import TimeTable, { addRecent, addToStore, isFav, removeFromStore, toggleFav } from "@/app/(tabs)/timetable";

export function TimetableDisplay({ routeNo, setRouteNo }: { routeNo: string | null, setRouteNo: Function }) {

    // let color = useColorScheme();
    let color = 'light'
    color = color == 'light' ? 'light' : 'dark';

    const [loading, setLoading] = useState(true);
    const [timetable, setTimetable] = useState<Timetable>({} as Timetable);
    const [index, setIndex] = useState(0)
    const [fav, setFav] = useState(false);

    useEffect(() => {
        (async () => {
            setFav(await isFav(routeNo));
        })();
    }, []);

    useEffect(() => {
        getRoute();
    })

    const getRoute = async () => {
        if (!loading) return;
        try {
            const res = await fetch(`http://127.0.0.1:8000/api/routes/${routeNo}?direction_id=${0}&current_time=${(new Date()).toISOString()}`
            );
            const r = await res.json();
            console.log(r)
            const data = formatResponse(r);
            setTimetable(data);
            setLoading(false);
            console.log(data)
            const routeObj = {
                name: routeNo as string,
                type: 'bus',
                start: data.source,
                end: data.destination,
                id: data.id
            }
            addRecent(routeObj as Route)


        } catch (e) {
            console.log(e);
            setRouteNo(null);
            setLoading(false);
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
                <ThemedView className="flex-row gap-2">
                    <Button onPress={() => setRouteNo(null)}><MaterialCommunityIcons name="keyboard-backspace" size={28} /></Button>
                    <ThemedText type="subtitle" style={{ marginTop: 8 }}>Route Timetable</ThemedText>
                </ThemedView>
                <TouchableOpacity style={styles.favourite} onPress={toggleFavourite}>
                    <MaterialCommunityIcons name={fav ? "heart" : "heart-outline"} size={28} color={color} />
                </TouchableOpacity>
            </ThemedView>
            {loading ? <></> :
                <ThemedView className="flex-row gap-2" >
                    <ThemedView>
                        <ThemedText style={styles.title}>{routeNo}</ThemedText>
                    </ThemedView>
                    <ThemedView>
                        <ThemedText style={styles.title}>{timetable.name}</ThemedText>
                    </ThemedView>
                </ThemedView>}
            <Separator />
            <ScrollView showsVerticalScrollIndicator={false}>
                {loading ?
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

export type Timetable = {
    name: string,
    source: string,
    destination: string,
    id: string,
    trips: Trip[]
}

export type Trip = {
    startTime: Date,
    id: string,
    stops: Stop[],
}

export type Stop = {
    name: string,
    delay: number,
    expectedTime: Date,
    relationship: string,
    id: string,
    seq: number,
    lat: number,
    long: number
}

type ApiReturn = {
    destination: string,
    direction_id: string,
    route_id: string,
    route_long_name: string,
    trips: {
        start_time: string,
        trip_id: string,
        stops: {
            arrival_delay: number,
            arrival_time: string,
            common_name: string,
            depature_delay: number,
            depature_time: string,
            latitude: number,
            longitude: number,
            schedule_relationship: string,
            stop_id: string,
            stop_sequence: number
        }[]
    }[],
}

const formatResponse = (data: ApiReturn): Timetable => {
    try {
        let ret: Timetable = {} as Timetable;
        ret.name = data.route_long_name;
        ret.id = data.route_id;
        ret.source = data.trips[0].stops[0].common_name;
        ret.destination = data.trips[0].stops[data.trips[0].stops.length - 1].common_name;
        ret.trips = data.trips.map(trip => {
            const stops = trip.stops.map(stop => {
                const arrivalTime = stop.arrival_time.split(':');
                const hh = parseInt(arrivalTime[0]);
                const mm = parseInt(arrivalTime[1]);
                const ss = parseInt(arrivalTime[2]);
                const date = new Date();
                const startTimeObj = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, ss)
                return {
                    name: stop.common_name,
                    delay: stop.arrival_delay,
                    expectedTime: startTimeObj,
                    relationship: stop.schedule_relationship.toString(),
                    id: stop.stop_id,
                    seq: stop.stop_sequence,
                    lat: stop.latitude,
                    long: stop.longitude
                }
            })
            const startTime = trip.start_time.split(':');
            const hh = parseInt(startTime[0]);
            const mm = parseInt(startTime[1]);
            const ss = parseInt(startTime[2]);
            const date = new Date();
            const startTimeObj = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, ss)

            return {
                startTime: startTimeObj,
                id: trip.trip_id,
                stops
            }
        })
        return ret;
    } catch (e) {
        console.log(e);
        return {} as Timetable;
    }
}

