// Main.js
import * as React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

// 🧩 Importamos todas las pantallas
import SeleccionMesa from "./SeleccionMesa";
import Pedidos from "./Pedidos";
import VerPedidos from "./VerPedidos";
import Configuracion from "./Configuracion";
import CorrelativoConfig from "./CorrelativoConfig";
import Cocina from "./Cocina"; // 👈 Agregamos la nueva pantalla
import HistorialPedidos from "./HistorialPedidos";


const Stack = createNativeStackNavigator();

export default function Main() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="SeleccionMesa"
        screenOptions={{
          headerStyle: { backgroundColor: "#0b0d22" },
          headerTintColor: "#fff",
          headerTitleAlign: "center",
          headerTitleStyle: { fontWeight: "bold" },
        }}
      >
        <Stack.Screen
          name="SeleccionMesa"
          component={SeleccionMesa}
          options={{ title: "Seleccionar Mesa" }}
        />
        <Stack.Screen
          name="Pedidos"
          component={Pedidos}
          options={{ title: "Tomar Pedido" }}
        />
        <Stack.Screen
          name="VerPedidos"
          component={VerPedidos}
          options={{ title: "Pedidos Guardados" }}
        />
        <Stack.Screen
          name="Configuracion"
          component={Configuracion}
          options={{ title: "Configuración" }}
        />
        <Stack.Screen
          name="CorrelativoConfig"
          component={CorrelativoConfig}
          options={{ title: "Correlativo de Pedidos" }}
        />
        <Stack.Screen
          name="Cocina"
          component={Cocina}
          options={{ title: "Panel de Cocina" }} // 👨‍🍳 Aquí está el panel
        />
        <Stack.Screen name="HistorialPedidos" 
        component={HistorialPedidos} 
        options={{ title: "Historial de Pedidos" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
