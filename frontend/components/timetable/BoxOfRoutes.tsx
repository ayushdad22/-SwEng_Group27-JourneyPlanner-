import React from "react";
import { ThemedView } from "../ThemedView";
import { ThemedText } from "../ThemedText";


export function BoxOfRoutes({ routes, title }: boxOfRoutesProps) {
  return (
    <ThemedView style={{ borderColor: 'red', borderWidth: 2 }}>
      <ThemedView style={{}}><ThemedText  style={{ fontWeight: 'bold', fontSize: 18 }}>{title}</ThemedText ></ThemedView>
      {routes.map(route => routeDisplay({ route }))}
    </ThemedView>
  );
}

function routeDisplay({ route }: { route: Route }) {
  return (
    <ThemedView style={{ flexDirection: 'row', gap: 2 }} key={route.name}>
      {/* <ThemedText >{route.type}</ThemedText > */}
      <ThemedText  style={{ minWidth: 40 }}>{route.name}</ThemedText >
      <ThemedText  style={{ flexShrink:1 }}>{route.start} &gt;&gt; {route.end}</ThemedText >
    </ThemedView>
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
}