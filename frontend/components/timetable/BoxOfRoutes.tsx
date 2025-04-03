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
    let transportIcon = '';
    let color = '';
    if (route.name === 'DART' || route.name === 'Commuter') {
      transportIcon = 'train';
      color = '#3df56e';
    } else if (route.name === 'Green' || route.name === 'Red') {
      transportIcon = 'tram';
      color = '#74CA76';
    } else if (route.type == 'bus') {
      transportIcon = 'bus';
      color = '#FBBC05';
    } else {
      transportIcon = 'bus-stop';
      color = '#9C27B0';
    }

    return (
      <View key={route.id}>
        {first ? <></> : <Separator />}
        <View style={styles.routeWrapper}>
          <TouchableOpacity
            style={styles.routeName}
            onPress={() => {
              if (route.type === 'stop') {
                console.log(route);
                setStop({
                  name: route.start,
                  id: route.name,
                  road: route.road,
                  type: 'stop',
                });
              } else {
                setRouteNo(route.name);
              }
            }}>
            <View style={styles.iconAndId}>
              <MaterialCommunityIcons
                name={transportIcon as any}
                size={28}
                color={color}
              />
              <Separator vertical={true}></Separator>
              <ThemedText style={styles.title}>{route.name}</ThemedText>
            </View>
            <View style={styles.name}>
              <ThemedText>
                {route.start}
                {route.end ? ' - ' + route.end : ''}
              </ThemedText>
              {route.road ? (
                <ThemedText
                  style={{
                    color: 'grey',
                    fontSize: 12,
                    textAlign: 'right',
                  }}>
                  {route.road}
                </ThemedText>
              ) : (
                <></>
              )}
            </View>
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
              color={'limegreen'}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ThemedView className='flex-col gap-2'>
      <ThemedView>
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
    padding: 5,
    minHeight: 60,
  },
  iconAndId: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
  },
  routeName: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  favourite: {
    marginLeft: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 90,
  },
  name: {
    flexDirection: 'column',
    textAlign: 'right',
    gap: 1,
    alignContent: 'center',
    justifyContent: 'space-evenly',
  },
});

export type Route = {
  name: string;
  type: 'bus' | 'intercity' | 'dart' | 'green' | 'red' | 'stop';
  start: string;
  end: string;
  road?: string;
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
