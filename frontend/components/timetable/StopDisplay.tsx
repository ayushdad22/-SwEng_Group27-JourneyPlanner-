import React, { useEffect, useState } from 'react';
import { ThemedView } from '../ThemedView';
import { ThemedText } from '../ThemedText';
import { StyleSheet } from 'react-native';
import { Button, Separator, SizableText, Spinner, View } from 'tamagui';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useColorScheme } from '@/hooks/useColorScheme';
import { ScrollView } from 'tamagui';
import { TouchableOpacity } from 'react-native';
import {
  addRecent,
  isFav,
  SearchResult,
  toggleFav,
} from '@/app/(tabs)/timetable';
import { Route } from './BoxOfRoutes';
import API_URL from '@/constants/API_URL';

export function StopDisplay({
  stop,
  setStop,
  setRouteNo,
}: {
  stop: SearchResult;
  setStop: Function;
  setRouteNo: Function;
}) {
  let color = useColorScheme();
  color = color == 'light' ? 'light' : 'dark';

  const [stopInfo, setStopInfo] = useState<StopInfo>({} as StopInfo);
  const [fav, setFav] = useState(false);

  useEffect(() => {
    (async () => {
      setFav(await isFav(stop.id));
    })();
  }, []);

  useEffect(() => {
    (async () => {
      await getAndSetStop();
    })();
  }, []);
  const getAndSetStop = async () => {
    try {
      const stopInfo = await getStop(stop);
      if (stopInfo instanceof Error) throw Error('Error with api');
      setStopInfo(stopInfo);
      const routeObj = {
        name: stop.id as string,
        type: 'stop',
        start: stop.name,
        end: '',
        id: stop.id,
        road: stop.road,
      };
      addRecent(routeObj as Route);
    } catch (e) {
      console.log(e);
      setStop(null);
      alert('No routes found going through stop.');
    }
  };

  async function toggleFavourite() {
    const routeObj = {
      name: stop.id as string,
      type: 'stop',
      start: stop.name,
      end: '',
      id: stop.id,
      road: stop.road,
    };
    setFav(await toggleFav(routeObj as Route));
  }

  return (
    <ThemedView
      style={{
        flex: 1,
        height: '100%',
        paddingHorizontal: 10,
        paddingTop: 10,
        flexDirection: 'column',
        gap: 10,
      }}>
      <ThemedView style={styles.topBar}>
        <ThemedView className='flex-row gap-2'>
          <Button onPress={() => setStop(null)}>
            <MaterialCommunityIcons name='keyboard-backspace' size={28} />
          </Button>
          <ThemedText type='subtitle' style={{ marginTop: 8 }}>
            Stop Timetable
          </ThemedText>
        </ThemedView>
        <TouchableOpacity style={styles.favourite} onPress={toggleFavourite}>
          <MaterialCommunityIcons
            name={fav ? 'heart' : 'heart-outline'}
            size={28}
            color={color}
          />
        </TouchableOpacity>
      </ThemedView>
      {!stopInfo ? (
        <></>
      ) : (
        <ThemedView
          className='flex-row gap-2'
          style={{ justifyContent: 'space-between' }}>
          <ThemedView className='flex-row gap-2'>
            <ThemedView>
              <ThemedText style={styles.title}>{stopInfo.id}</ThemedText>
            </ThemedView>
            <ThemedView>
              <ThemedText style={styles.title}>{stop.name}</ThemedText>
            </ThemedView>
          </ThemedView>
          <ThemedView className='flex-row gap-2 justify-end'></ThemedView>
        </ThemedView>
      )}
      <Separator />
      <ScrollView showsVerticalScrollIndicator={false}>
        {stopInfo.routes == undefined ? (
          <ThemedView style={{ padding: 128 }}>
            <Spinner />{' '}
          </ThemedView>
        ) : (
          <View className='flex-col gap-2'>
            {stopInfo.routes.map((route, index) => {
              let transportIcon = '';
              let color = '';
              if (route.name === 'DART' || route.name === 'Commuter') {
                transportIcon = 'train';
                color = '#3df56e';
              } else if (route.name === 'Green' || route.name === 'Red') {
                transportIcon = 'tram';
                color = '#74CA76';
              } else {
                transportIcon = 'bus-stop';
                color = '#9C27B0';
              }
              return (
                <View key={index}>
                  {index == 0 ? <></> : <Separator />}
                  <TouchableOpacity
                    style={styles.routeContainer}
                    onPress={() => {
                      setRouteNo(route.id);
                    }}>
                    <View style={styles.iconAndId}>
                      <MaterialCommunityIcons
                        name={transportIcon as any}
                        size={28}
                        color={color}
                      />
                      <Separator vertical={true}></Separator>
                      <ThemedText style={styles.title}>{route.id}</ThemedText>
                    </View>
                    <Separator vertical={true}></Separator>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexGrow: 1,
                      }}>
                      <ThemedText
                        style={{
                          color: 'grey',
                          fontSize: 12,
                          textAlign: 'right',
                          overflowX: 'hidden',
                        }}>
                        {route.name}
                      </ThemedText>
                      <SizableText
                        style={{
                          flexGrow: 1,
                          textAlign: 'right',
                          fontSize: 18,
                          fontFamily: 'monospace',
                        }}>
                        {route.scheduled_time.toLocaleTimeString().slice(0, 5)}
                      </SizableText>
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  routeContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 50,
    gap: 5,
  },
  iconAndId: {
    flexDirection: 'row',
    alignContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 50,
  },
  name: {
    flex: 1,
    flexDirection: 'column',
    textAlign: 'right',
    gap: 1,
    alignContent: 'center',
    justifyContent: 'space-evenly',
  },
  icon: {
    paddingLeft: 10,
    alignContent: 'center',
    alignItems: 'center',
  },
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
    marginTop: 8,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

type ApiReturn = {
  stop_id: string;
  stop_code: string;
  routes: {
    trip_id: string;
    route_id: string;
    route_short_name: string;
    route_long_name: string;
    direction_id: number;
    scheduled_arrival_time: string;
    updated_arrival_time: string;
    delay_seconds: number;
  }[];
};

type StopInfo = {
  id: string;
  name: string;
  road: string;
  routes: RouteFromStop[];
};

type RouteFromStop = {
  id: string;
  name: string;
  scheduled_time: Date;
};

const formatResponse = (
  data: ApiReturn,
  stop: SearchResult
): StopInfo | Error => {
  try {
    let ret: StopInfo = {} as StopInfo;
    ret.name = stop.name;
    ret.id = stop.id;
    ret.routes = data.routes.map((route) => {
      const time = route.scheduled_arrival_time.split(':');
      const hh = parseInt(time[0]);
      const mm = parseInt(time[1]);
      const ss = parseInt(time[2]);
      const date = new Date();
      const timeObj = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        hh,
        mm,
        ss
      );
      return {
        id: route.route_short_name,
        name: route.route_long_name,
        scheduled_time: timeObj,
      };
    });
    return ret;
  } catch (e) {
    console.log(data);
    return new Error('Error with api');
  }
};



export const getStop = async (
  stop: SearchResult,
  time?: Date
): Promise<StopInfo | Error> => {
  if (!time) time = new Date();
  console.log(`${API_URL}/api/stops/${stop.id}?stop_code=${stop.id
    }&current_time=${time.toISOString()}`)
  const res = await fetch(
    `${API_URL}/api/stops/${stop.id}?stop_code=${stop.id
    }&current_time=${time.toISOString()}`
  );
  const r = await res.json();
  console.log(r);
  try {
    const data = formatResponse(r, stop);
    return data;
  } catch (e) {
    console.log(e);
    console.log(r);
    return new Error("Couldn't get stop");
  }
};
