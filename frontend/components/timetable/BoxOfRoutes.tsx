import React, { SetStateAction } from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";
import { Button, Card, Separator } from "tamagui";
import { TouchableOpacity, View } from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme.web";
export function BoxOfRoutes({ routes, title, setRoute }: boxOfRoutesProps) {
  return (
    <ThemedView className="flex-col gap-2">
      <ThemedView style={{}}><ThemedText type="subtitle">{title}</ThemedText></ThemedView>
      <Separator></Separator>
      {routes.map(route => routeDisplay({ route, setRoute }))}
    </ThemedView>
  );
}

function routeDisplay({ route, setRoute }: { route: Route, setRoute: Function }) {
  let color = useColorScheme();
  color = color == 'light' ? 'light' : 'dark';
  return (
    <TouchableOpacity onPress={() => setRoute(route)}>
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
      }} key={route.name}>
        <ThemedText style={{ minWidth: 40 }}>{route.name}</ThemedText >
        <Separator vertical={true}></Separator>
        <ThemedText style={{ flexShrink: 1 }}>{route.start} &gt;&gt; {route.end}</ThemedText >
      </ThemedView>
    </TouchableOpacity>
  )
}

export type Route = {
  name: string,
  type: 'bus' | 'train' | 'luas' | 'dart',
  start: string,
  end: string
};

export type boxOfRoutesProps = {
  title: string,
  routes: Route[]
  setRoute: Function;
}
