import { ThemedView } from "@/components/ThemedView";
import { BoxOfRoutes, Route } from "@/components/timetable/BoxOfRoutes";
import { TextInput, TouchableOpacity } from "react-native";
import { Separator, View } from "tamagui";
import React, { useEffect } from "react";
import { useState } from "react";
import { useColorScheme } from "@/hooks/useColorScheme";
import { TimetableDisplay } from "@/components/timetable/TimetableDisplay";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { routesData } from '@/assets/routes';
import { stopsData } from '@/assets/stops'
import Fuse from 'fuse.js';
import { ThemedText } from "@/components/ThemedText";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StyleSheet } from "react-native";
const routeOptions = {
    threshold: 0.3,
    limit: 5,
    keys: [
        "route",
        "title"
    ]
};
const stopOptions = {
    threshold: 0.3,
    limit: 5,
    keys: [
        "plateCode",
        "name",
        "road"
    ]
};

const routeSearch = new Fuse(routesData, routeOptions);
const stopSearch = new Fuse(stopsData, stopOptions);


export default function TimeTable() {
    const [routeNo, setRouteNo] = useState<null | string>(null);
    const [search, setSearch] = useState('');
    const [favourites, setFavourites] = useState<Route[]>([]);
    const [recents, setRecents] = useState<Route[]>([]);
    const [update, setUpdate] = useState(false);
    const [searchResults, setSearchResults] = useState<searchResult[]>([]);

    let color = useColorScheme();
    color = color == 'light' ? 'light' : 'dark';
    useEffect(() => {
        (async () => {
            setUpdate(true);
            setFavourites(await getStore('favourites'));
            setRecents(await getStore('recents'));
            setSearch('');
        })();
    }, [routeNo, update]);

    const makeSearch = async () => {
        try {
            // const res = await fetch('http://127.0.0.1:8000/api/routes/' + search)
            setRouteNo(search);
            setSearch('');
            setSearchResults([]);
        } catch (e) {
            console.error(e);
            alert("Unable to fetch route data");
        }

    }

    const fuzzySearch = (search: string) => {
        const results = routeSearch.search(search, routeOptions)
        const routes = results.map(r => { return { name: r.item.title, id: r.item.route } })

        console.log(stopSearch.search(search,stopOptions))

        setSearchResults(routes);
    }

    return (

        <SafeAreaView className="flex-1">
            <>
                {routeNo ?
                    <TimetableDisplay routeNo={routeNo} setRouteNo={setRouteNo} />
                    :
                    <ThemedView className="flex-col p-2">
                        <ThemedView className="flex">
                            <ThemedView className="flex-row gap-2">
                                <TextInput className="grow shadow h-10 rounded-full p-4" placeholder="Search for a route" onSubmitEditing={makeSearch} value={search} onChangeText={(event) => { fuzzySearch(event); setSearch(event) }}></TextInput>
                            </ThemedView>
                            <Separator className='mt-2' />
                        </ThemedView>
                        {search !== '' ?
                            <ThemedView>
                                {searchResults.length === 0 ? <ThemedText>No results found</ThemedText> : <></>}
                                {searchResults.map((route, i) => {
                                    return (
                                        <ThemedView style={styles.routeWrapper} key={i}>
                                            <TouchableOpacity onPress={() => { setRouteNo(route.name) }} style={styles.routeName}
                                            >
                                                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'flex-start', gap: 10 }}>
                                                        <ThemedText style={styles.title}>{route.name}</ThemedText>
                                                        <Separator vertical={true}></Separator>
                                                        <ThemedText>{route.id}</ThemedText>
                                                    </View>
                                                    <MaterialCommunityIcons style={{ marginTop: 10 }} name="arrow-right" size={18} color={color} />
                                                </View>
                                            </TouchableOpacity>
                                        </ThemedView>
                                    )
                                })}
                            </ThemedView> :
                            <ThemedView style={{ gap: 2 }}>
                                <BoxOfRoutes setRouteNo={setRouteNo} routes={favourites} title={'Favourites'} update={update} setUpdate={setUpdate}></BoxOfRoutes>
                                <BoxOfRoutes setRouteNo={setRouteNo} routes={recents} title={'Recents'} update={update} setUpdate={setUpdate} hideFavourites={true}></BoxOfRoutes>
                            </ThemedView>
                        }
                    </ThemedView >
                }
            </>
        </SafeAreaView >
    );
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
        flexGrow: 0
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        minWidth: 90
    }
})

export const addToStore = async (route: Route, storeName: string) => {
    try {
        if (storeName === null) return;
        let storeJSON = await AsyncStorage.getItem(storeName);
        if (!storeJSON) storeJSON = '[]';
        let storeObj = JSON.parse(storeJSON);
        if (!Array.isArray(storeObj)) storeObj = [];
        storeObj.push(route);
        storeJSON = JSON.stringify(storeObj);
        await AsyncStorage.setItem(storeName, storeJSON);
    } catch (e) {
        console.error(e);
    }
}

export const addRecent = async (route: Route) => {
    try {
        let recents = await getStore('recents');
        recents = recents.filter(r => r.id !== route.id);
        recents.unshift(route);
        if (recents.length > 5) recents.pop();
        await AsyncStorage.setItem('recents', JSON.stringify(recents));
    } catch (e) {
        console.error(e);
    }
}

export const removeFromStore = async (route: Route, storeName: string) => {
    try {
        if (storeName === null) return;
        let storeJSON = await AsyncStorage.getItem(storeName);
        if (!storeJSON) return;
        let storeObj = JSON.parse(storeJSON);
        if (!Array.isArray(storeObj)) return;
        storeObj = storeObj.filter(r => r.id !== route.id);
        storeJSON = JSON.stringify(storeObj);
        await AsyncStorage.setItem(storeName, storeJSON);
    } catch (e) {
        console.error(e);
    }
}

export const getStore = async (storeName: string) => {
    try {
        if (storeName === null) return [];
        let storeJSON = await AsyncStorage.getItem(storeName);
        if (!storeJSON) return [];
        let storeObj = JSON.parse(storeJSON);
        if (!Array.isArray(storeObj)) return [];
        return storeObj;
    } catch (e) {
        console.error(e);
        return [];
    }
}

export const isFav = async (routeNo: string | null) => {
    if (routeNo === null) return false;
    let favs = await getStore('favourites');
    return favs.some(r => r.name === routeNo);
}

export const toggleFav = async (route: Route) => {

    let fav = await isFav(route.name);
    if (fav) {
        removeFromStore(route, 'favourites');
        return false;
    } else {
        addToStore(route, 'favourites');
        return true;
    }
}

type searchResult = {
    name: string,
    id: string
}