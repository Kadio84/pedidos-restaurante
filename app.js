// 📱 App.js — principal con header visible en Configuración
import * as React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";



// Pantallas
import LoginUsuarios from "./LoginUsuarios";
import SeleccionMesa from "./SeleccionMesa";
import Pedidos from "./Pedidos";
import VerPedidos from "./VerPedidos";
import Configuracion from "./Configuracion";
import Cocina from "./Cocina";
import CorrelativoConfig from "./CorrelativoConfig";
import HistorialPedidos from "./HistorialPedidos";
import Usuarios from "./Usuarios";
import ConfiguracionGeneral from "./ConfiguracionGeneral";
import ConfigMesas from "./ConfigMesas";
import ConfigMozos from "./ConfigMozos";
import ConfigMenu from "./ConfigMenu";
import Delivery from "./Delivery";
import Compras from "./Compras";
import Inventario from "./Inventario";
import StockPiezas from "./StockPiezas";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
     
 <Stack.Navigator
        initialRouteName="LoginUsuarios" // 🔑 Primera pantalla
        screenOptions={{
          headerStyle: { backgroundColor: "#1b2445" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "bold" },
          headerTitleAlign: "center",
        }}
      >
        {/* 🔐 Login */}
        <Stack.Screen
          name="LoginUsuarios"
          component={LoginUsuarios}
          options={{ headerShown: false }}
        />

        {/* 🍽️ Pantalla del mozo */}
        <Stack.Screen
          name="SeleccionMesa"
          component={SeleccionMesa}
          options={{ title: "Seleccionar Mesa" }}
        />

        <Stack.Screen
          name="Pedidos"
          component={Pedidos}
          options={{ title: "Tomar Pedidos" }}
        />

        <Stack.Screen
          name="VerPedidos"
          component={VerPedidos}
          options={{ title: "Pedidos Guardados" }}
        />

        {/* ⚙️ Configuración visible con flecha atrás */}
        <Stack.Screen
          name="Configuracion"
          component={Configuracion}
          options={{
            title: "Configuración",
            headerStyle: { backgroundColor: "#1b2445" },
            headerTintColor: "#fff",
            headerTitleStyle: { fontWeight: "bold" },
            headerTitleAlign: "center",
          }}
        />

        <Stack.Screen
          name="CorrelativoConfig"
          component={CorrelativoConfig}
          options={{ title: "Correlativo de Pedidos" }}
        />

        {/* 👨‍🍳 Panel de cocina */}
        <Stack.Screen
          name="Cocina"
          component={Cocina}
          options={{
            title: "Cocina",
            headerStyle: { backgroundColor: "#1b2445" },
            headerTintColor: "#fff",
            headerTitleAlign: "center",
          }}
        />

        {/* 🧾 Historial */}
        <Stack.Screen
          name="HistorialPedidos"
          component={HistorialPedidos}
          options={{ title: "Historial de Pedidos" }}
        />

        {/* 👥 Gestión de usuarios */}
        <Stack.Screen
          name="Usuarios"
          component={Usuarios}
          options={{ title: "Usuarios" }}
        />
        <Stack.Screen
          name="ConfiguracionGeneral"
          component={ConfiguracionGeneral}
          options={{ title: "Configuración", headerShown: true }}
        />
        <Stack.Screen
          name="ConfigMesas"
          component={ConfigMesas}
          options={{ title: "Configurar Mesas" }}
        />
        <Stack.Screen
          name="ConfigMozos"
          component={ConfigMozos}
          options={{ title: "Configurar Mozos" }}
        />
        <Stack.Screen
          name="ConfigMenu"
          component={ConfigMenu}
          options={{ title: "Configurar Menú" }}
        />
        <Stack.Screen 
        name="Delivery" 
        component={Delivery} 
        />
        <Stack.Screen
         name="Compras"
         component={Compras} 
         />
        <Stack.Screen 
        name="Inventario" 
        component={Inventario} 
        />
        <Stack.Screen
         name="StockPiezas"
          component={StockPiezas}
           />

      </Stack.Navigator>


    </NavigationContainer>
  );
}

