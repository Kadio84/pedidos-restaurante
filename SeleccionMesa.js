// 📄 SeleccionMesa.js — sincroniza automáticamente con Firestore + botón de cerrar sesión
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import { doc, onSnapshot } from "firebase/firestore";

export default function SeleccionMesa({ navigation }) {
  const [mesas, setMesas] = useState([]);
  const [mozos, setMozos] = useState([]);
  const [mesaSeleccionada, setMesaSeleccionada] = useState("");
  const [mozoSeleccionado, setMozoSeleccionado] = useState("");

  // 🧩 Escucha en tiempo real los cambios en CONFIG/GENERAL
  useEffect(() => {
    const ref = doc(db, "CONFIG", "GENERAL");

    const unsubscribe = onSnapshot(
      ref,
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          console.log("🔥 Configuración actualizada:", data);

          const m = data.mesas || [];
          const z = data.mozos || [];
          const menu = data.menu || [];

          setMesas(m);
          setMozos(z);

          // 💾 Guarda respaldo local
          await AsyncStorage.setItem("MESAS", JSON.stringify(m));
          await AsyncStorage.setItem("MOZOS", JSON.stringify(z));
          await AsyncStorage.setItem("MENU", JSON.stringify(menu));
        } else {
          console.log("⚠️ No existe CONFIG/GENERAL, usando datos locales.");
          const m = await AsyncStorage.getItem("MESAS");
          const z = await AsyncStorage.getItem("MOZOS");
          if (m) setMesas(JSON.parse(m));
          if (z) setMozos(JSON.parse(z));
        }
      },
      (error) => {
        console.error("❌ Error escuchando CONFIG:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  // 🚀 Continuar
  const continuar = () => {
    if (!mesaSeleccionada || !mozoSeleccionado) {
      Alert.alert("⚠️ Falta seleccionar", "Selecciona una mesa y un mozo.");
      return;
    }

    navigation.navigate("Pedidos", {
      mesa: mesaSeleccionada,
      mozo: mozoSeleccionado,
    });
  };

  // 🚪 Cerrar sesión
  const cerrarSesion = async () => {
    await AsyncStorage.removeItem("USUARIO_ACTUAL");
    navigation.replace("LoginUsuarios");
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* 🚪 Botón de cerrar sesión */}
      <TouchableOpacity style={styles.logoutBtn} onPress={cerrarSesion}>
        <Text style={styles.logoutText}>🚪</Text>
      </TouchableOpacity>

      {/* ⚙️ Ir a configuración */}
      <TouchableOpacity
        style={styles.settingsBtn}
        onPress={() => navigation.navigate("ConfiguracionGeneral")}
      >
        <Text style={styles.settingsIcon}>⚙️</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Seleccionar Mesa</Text>

        {/* 🪑 Mesas */}
        <Text style={styles.subtitle}>🪑 Selecciona la mesa</Text>
        <View style={styles.grid}>
          {mesas.length === 0 ? (
            <Text style={styles.emptyText}>No hay mesas configuradas</Text>
          ) : (
            mesas.map((m, i) => (
              <TouchableOpacity
                key={`${m}-${i}`}
                style={[
                  styles.item,
                  mesaSeleccionada === m && styles.itemSelected,
                ]}
                onPress={() => setMesaSeleccionada(m)}
              >
                <Text
                  style={[
                    styles.itemText,
                    mesaSeleccionada === m && styles.itemTextSelected,
                  ]}
                >
                  {m}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* 👩‍🍳 Mozos */}
        <Text style={styles.subtitle}>👩‍🍳 Selecciona el mozo</Text>
        <View style={styles.grid}>
          {mozos.length === 0 ? (
            <Text style={styles.emptyText}>No hay mozos configurados</Text>
          ) : (
            mozos.map((z, i) => (
              <TouchableOpacity
                key={`${z}-${i}`}
                style={[
                  styles.item,
                  mozoSeleccionado === z && styles.itemSelected,
                ]}
                onPress={() => setMozoSeleccionado(z)}
              >
                <Text
                  style={[
                    styles.itemText,
                    mozoSeleccionado === z && styles.itemTextSelected,
                  ]}
                >
                  {z}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Botones principales */}
        <TouchableOpacity style={styles.btn} onPress={continuar}>
          <Text style={styles.btnText}>Continuar ➡️</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#2b2e50" }]}
          onPress={() => navigation.navigate("VerPedidos")}
        >
          <Text style={styles.btnText}>📋 Ver pedidos guardados</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#ffaa00", marginTop: 10 }]}
          onPress={() => navigation.navigate("HistorialPedidos")}
        >
          <Text style={styles.btnText}>📜 Ver historial de pedidos</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16, alignItems: "center" },
  title: {
    color: "white",
    fontWeight: "bold",
    fontSize: 20,
    marginBottom: 12,
    marginTop: 40,
  },
  // ⚙️ Configuración (derecha)
  settingsBtn: {
    position: "absolute",
    top: 10,
    right: 15,
    padding: 6,
    zIndex: 10,
  },
  settingsIcon: { color: "#9cf", fontSize: 22 },

  // 🚪 Cerrar sesión (izquierda)
  logoutBtn: {
    position: "absolute",
    top: 10,
    left: 15,
    backgroundColor: "#ff4c4c",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    zIndex: 10,
  },
  logoutText: { color: "white", fontWeight: "bold", fontSize: 16 },

  subtitle: {
    color: "#9cf",
    fontWeight: "bold",
    fontSize: 16,
    marginTop: 20,
    marginBottom: 8,
    alignSelf: "flex-start",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 10,
  },
  item: {
    backgroundColor: "#1a1d33",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    margin: 6,
  },
  itemSelected: { backgroundColor: "#4c5cff" },
  itemText: { color: "white", fontWeight: "bold" },
  itemTextSelected: { color: "white" },
  btn: {
    backgroundColor: "#4c5cff",
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
    alignItems: "center",
    width: "90%",
  },
  btnText: { color: "white", fontWeight: "bold" },
  emptyText: { color: "#888", marginVertical: 10, fontStyle: "italic" },
});
