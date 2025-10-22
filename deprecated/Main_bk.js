import * as React from "react";
//import { createNativeStackNavigator } from "@react-navigation/native-stack";
import App from "./Pedidos";
import VerPedidos from "./VerPedidos";

//const Stack = createNativeStackNavigator();

export default function Main() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Pedidos"
        screenOptions={{
          headerStyle: { backgroundColor: "#0b0d22" },
          headerTintColor: "#fff",
          headerTitleAlign: "center",
        }}
      >
        <Stack.Screen name="Pedidos" component={App} />
        <Stack.Screen name="VerPedidos" component={VerPedidos} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
