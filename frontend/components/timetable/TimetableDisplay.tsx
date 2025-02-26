import React, { Component, ReactComponentElement, SetStateAction, useEffect, useState } from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";
import { Button, Card, H1, H2, H3, ProgressIndicator, Separator, Spinner, XStack } from "tamagui";
import { Route } from "./BoxOfRoutes";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useColorScheme } from "@/hooks/useColorScheme";
import { ScrollView } from "tamagui";
import { ActivityIndicator } from "react-native";
import { RouteDisplay } from "./RouteDisplay";
import { IconSymbol } from "../ui/IconSymbol";

export function TimetableDisplay({ routeNo, setRouteNo }: { routeNo: number | null, setRouteNo: Function }) {

    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';

    const [route, setRoute] = useState(null)
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [index, setIndex] = useState(0);

    const getRoute = async () => {
        if (!loading) return;
        try {
            const res = await fetch('http://127.0.0.1:8000/api/routes/' + routeNo);
            const r = await res.json();
            setData(r);
            setLoading(false);
        } catch (e) {
            console.log(e);
            // alert('There was an error fetching the timetable');
            setData(dakeFata)
            setLoading(false)
        }
    }

    useEffect(() => {
        getRoute();
    })

    return (
        <ThemedView className="p-2 flex-col justify-between gap-2" style={{ height: '100%' }}>
            <ThemedView className="flex flex-row justify-between gap-2">
                <Button onPress={() => setRouteNo(null)}><MaterialCommunityIcons name="keyboard-backspace" size={28} /></Button>
                <ThemedText type="subtitle" style={{ marginTop: 'auto' }}>Route Timetable</ThemedText>
            </ThemedView>
            {loading ? <></> : <ThemedView className="flex-row gap-2">
                <ThemedView>
                    <ThemedText>{data[index].route_id}</ThemedText>
                </ThemedView>
                <Separator vertical={true} />
                <ThemedView>
                    <ThemedText>{data[index].route_long_name}</ThemedText>
                </ThemedView>
            </ThemedView>}
            <Separator />
            <ScrollView style={{ flexGrow: 1, }} showsVerticalScrollIndicator={false}>
                {loading ?
                    <ThemedView style={{ padding: 128 }}>
                        <Spinner />                   </ThemedView>
                    : <RouteDisplay route={data[index]} />
                    // : <ThemedText>{JSON.stringify(data)}</ThemedText>
                }
            </ScrollView>
            <ThemedView className="flex-row" style={{ width: '100%', justifyContent: 'space-between' }}>
                <MaterialCommunityIcons onPress={() => changeTimetable('pp', index, setIndex, data)} name="chevron-double-left" size={32} color={color} />
                <MaterialCommunityIcons onPress={() => changeTimetable('p', index, setIndex, data)} name="chevron-left" size={32} color={color}  />
                <MaterialCommunityIcons onPress={() => changeTimetable('f', index, setIndex, data)} name="chevron-right" size={32} color={color}  />
                <MaterialCommunityIcons onPress={() => changeTimetable('ff', index, setIndex, data)} name="chevron-double-right" size={32} color={color}  />

            </ThemedView>
        </ThemedView>
    )
}

const changeTimetable = (direction: 'pp' | 'p' | 'f' | 'ff', index: number, setIndex: Function, data) => {
    switch (direction) {
        case 'pp':
            setIndex(0);
            break;
        case 'p':
            if (index == 0) break;
            setIndex(index - 1);
            break;
        case 'f':
            if (index == data.length - 1) break;
            setIndex(index + 1);
            break;
        case 'ff':
            setIndex(data.length - 1);
            break;
    }
}


// const dakeFata: Timetable = {
//     name: '133',
//     stops: [
//         { "stopNo": "135561", "name": "Colley Row, Wicklow", "boardingAt": "16:00" },
//         { "stopNo": "106061", "name": "Convent Road, Wicklow", "boardingAt": "16:02" },
//         { "stopNo": "110611", "name": "Rosehill, Ballynerrin", "boardingAt": "16:04" },
//         { "stopNo": "135551", "name": "Grand Hotel, Wicklow", "boardingAt": "16:10" },
//         { "stopNo": "106081", "name": "Tesco Wicklow, Wicklow", "boardingAt": "16:14" },
//         { "stopNo": "110671", "name": "Wicklow Primary HC, Knockrobin (Wicklow)", "boardingAt": "16:16" },
//         { "stopNo": "110631", "name": "Knockrobin, Knockrobin (Wicklow)", "boardingAt": "16:17" },
//         { "stopNo": "106091", "name": "Rathnew, Rathnew", "boardingAt": "16:19" },
//         { "stopNo": "110641", "name": "Rathnew North, Rathnew", "boardingAt": "16:20" },
//         { "stopNo": "106141", "name": "Ashford, Ashford", "boardingAt": "16:24" },
//         { "stopNo": "106151", "name": "Ashford, Ashford", "boardingAt": "16:26" },
//         { "stopNo": "106161", "name": "Rathmore, Kiltimon", "boardingAt": "16:32" },
//         { "stopNo": "4657", "name": "Newcastle Hospital, Newcastle", "boardingAt": "16:35" },
//         { "stopNo": "7279", "name": "Newtown Bsns Ctr, Newcastle", "boardingAt": "16:36" },
//         { "stopNo": "4658", "name": "Springfield Heights, Newtownmountkennedy", "boardingAt": "16:37" },
//         { "stopNo": "4659", "name": "Newtownmountkennedy, Newtownmountkennedy", "boardingAt": "16:39" },
//         { "stopNo": "4660", "name": "Coillte Offices, Newtownmountkennedy", "boardingAt": "16:42" },
//         { "stopNo": "4661", "name": "Garden Village, Newtownmountkennedy", "boardingAt": "16:42" },
//         { "stopNo": "4238", "name": "Footbridge, Kilpedder", "boardingAt": "16:44" },
//         { "stopNo": "4239", "name": "Glenview Park, Kilpedder", "boardingAt": "16:45" },
//         { "stopNo": "4237", "name": "Killickabawn, Kilpedder", "boardingAt": "16:47" },
//         { "stopNo": "106261", "name": "Glenview Hotel, Kilmurray South", "boardingAt": "16:50" },
//         { "stopNo": "106271", "name": "Kilmurry, Kilmurray North", "boardingAt": "16:51" },
//         { "stopNo": "4533", "name": "Kilmacanogue, Kilmacanoge", "boardingAt": "16:53" },
//         { "stopNo": "3143", "name": "Hospital, Loughlinstown", "boardingAt": "17:02" },
//         { "stopNo": "3145", "name": "Willow Court, Carrickmines", "boardingAt": "17:03" },
//         { "stopNo": "5127", "name": "Cabinteely Bypass, Cabinteely", "boardingAt": "17:05" },
//         { "stopNo": "5128", "name": "Clonkeen Road, Cabinteely", "boardingAt": "17:07" },
//         { "stopNo": "2062", "name": "Newtownpark Avenue, Galloping Green", "boardingAt": "17:11" },
//         { "stopNo": "4727", "name": "Laurence Park, Stillorgan", "boardingAt": "17:13" },
//         { "stopNo": "768", "name": "UCD Belfield, Belfield", "boardingAt": "17:18" },
//         { "stopNo": "770", "name": "RTE, Donnybrook", "boardingAt": "17:20" },
//         { "stopNo": "772", "name": "Donnybrook Garage, Donnybrook", "boardingAt": "17:21" },
//         { "stopNo": "909", "name": "Fitzwilliam Place, Dublin City South", "boardingAt": "17:30" },
//         { "stopNo": "135331", "name": "Dawson Street, Dublin City South", "boardingAt": "17:34" },
//         { "stopNo": "100111", "name": "Westland Row, Dublin City South", "boardingAt": "17:39" },
//         { "stopNo": "135001", "name": "Busáras, Dublin Busaras", "boardingAt": "17:45" }

//     ]
// }
