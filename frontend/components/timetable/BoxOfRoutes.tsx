import React, {
  SetStateAction,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { ThemedView } from '../ThemedView';
import { ThemedText } from '../ThemedText';
import { Separator } from 'tamagui';
import { OpaqueColorValue, TouchableOpacity, View } from 'react-native';
import { useColorScheme } from '@/hooks/useColorScheme.web';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet } from 'react-native';
import { isFav, SearchResult, toggleFav } from '@/app/(tabs)/timetable';

export function BoxOfRoutes({
  routes,
  title,
  setRouteNo: setRouteNo,
  update,
  setUpdate,
  hideFavourites,
  setStop,
}: boxOfRoutesProps) {
  let colorScheme = useColorScheme();
  let color = (colorScheme == 'light' ? 'light' : 'dark') as
    | string
    | OpaqueColorValue
    | undefined;
  const [routesArr, setRoutesArr] = useState<Route[]>([]);

  useEffect(() => {
    (async () => {
      let tempArr = [];
      for (let i = 0; i < routes.length; i++) {
        let fav = await isFav(routes[i].name);
        let route = routes[i];
        route.fav = fav;
        tempArr.push(route);
      }
      setRoutesArr(tempArr);
    })();
  }, [routes]);

  function routeDisplay({ route, first }: { route: Route; first: Boolean }) {
    return (
      <View key={route.id}>
        {first ? <></> : <Separator />}
        <View style={styles.routeWrapper}>
          <TouchableOpacity
            style={styles.routeName}
            onPress={() => {
              if (route.type === 'stop') {
                console.log('BoxOfRoutes')
                console.log(route);
                const stop:SearchResult = {
                  id: route.id,
                  name: route.start,
                  type: 'stop',
                  score: 0
                }
                setStop(stop);
                return;
              }
              setRouteNo(route.name);
            }}>
            <ThemedText style={styles.title}>{route.name}</ThemedText>
            <Separator vertical={true}></Separator>
            <ThemedText>
              {route.start}
              {route.end ? ' - ' + route.end : ''}
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.favourite}
            onPress={() => {
              toggleFav(route);
              setUpdate(!update);
            }}>
            <MaterialCommunityIcons
              name={route.fav ? 'heart' : 'heart-outline'}
              size={28}
              color={color}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ThemedView className='flex-col gap-2'>
      <ThemedView style={{}}>
        <ThemedText type='subtitle'>{title}</ThemedText>
      </ThemedView>
      {routesArr.map((route, index) => {
        if (hideFavourites && route.fav) return;
        const r = routeDisplay({ route, first: index == 0 });
        return r;
      })}
    </ThemedView>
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
    flexGrow: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 90,
  },
});

export type Route = {
  name: string;
  type: 'bus' | 'intercity' | 'dart' | 'green' | 'red' | 'stop';
  start: string;
  end: string;
  id: string;
  direction?: 0 | 1;
  fav?: boolean;
};

export type boxOfRoutesProps = {
  title: string;
  routes: Route[];
  setRouteNo: Function;
  update: boolean;
  setUpdate: Function;
  hideFavourites?: boolean;
  setStop: Function;
};
