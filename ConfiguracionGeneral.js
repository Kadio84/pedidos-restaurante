// 📄 ConfiguracionGeneral.js — menú principal de configuración (versión final con botón Volver + Cerrar sesión)
import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function ConfiguracionGeneral({ navigation }) {
  const opciones = [
    { icon: "🪑", label: "Mesas", route: "ConfigMesas", color: "#00bfff" },
    { icon: "👩‍🍳", label: "Mozos", route: "ConfigMozos", color: "#0e0accff" },
    { icon: "🍽️", label: "Menú", route: "ConfigMenu", color: "#ffb347" },
    { icon: "👥", label: "Usuarios", route: "Usuarios", color: "#4c5cff" },
    { icon: "🧾", label: "Correlativo", route: "CorrelativoConfig", color: "#ff6b6b" },
    { icon: "📊", label: "Reportes", route: "HistorialPedidos", color: "#ffaa0086" },
    { icon: "👨‍🍳", label: "Cocina", route: "Cocina", color: "#00bcd4" },
    { icon: "📋", label: "VerPedidos", route: "VerPedidos", color: "#0ed197ff" },
    { icon: "📥", label: "Compras", route: "Compras", color: "#00bfff" },
    { icon: "📦", label: "Inventario", route: "Inventario", color: "#0b6dafff" },
    { icon: "🍗", label: "Stock Piezas", route: "StockPiezas", color: "#ffb347" },

  ];

  // 🚪 Cerrar sesión
  const cerrarSesion = async () => {
    Alert.alert(
      "Cerrar sesión",
      "¿Seguro que deseas salir del sistema?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, salir",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.removeItem("USUARIO_ACTUAL");
            navigation.replace("LoginUsuarios");
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>⚙️ Configuración General</Text>

        {/* 🟩 Cuadrícula principal */}
        <View style={styles.grid}>
          {opciones.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.card, { backgroundColor: item.color }]}
              onPress={() => navigation.navigate(item.route)}
            >
              <Text style={styles.icon}>{item.icon}</Text>
              <Text style={styles.label}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 🔙 Botón de volver al inicio */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate("SeleccionMesa")}
        >
          <Text style={styles.backText}>⬅️ Volver al inicio</Text>
        </TouchableOpacity>

        {/* 📴 Cerrar sesión */}
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: "#ff4c4c", marginTop: 15 }]}
          onPress={cerrarSesion}
        >
          <Text style={styles.backText}>📴 Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: {
    padding: 20,
    alignItems: "center",
  },
  title: {
    color: "white",
    fontWeight: "bold",
    fontSize: 22,
    marginBottom: 20,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16,
  },
  card: {
    width: "40%",
    aspectRatio: 1,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    margin: 10,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  icon: { fontSize: 36 },
  label: {
    color: "white",
    fontWeight: "bold",
    marginTop: 8,
    fontSize: 16,
    textAlign: "center",
  },
  backBtn: {
    marginTop: 30,
    backgroundColor: "#4c5cff",
    borderRadius: 10,
    padding: 14,
    width: "90%",
    alignItems: "center",
    elevation: 5,
  },
  backText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});
