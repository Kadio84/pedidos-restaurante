import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Vibration,
  Platform,
} from "react-native";
import { Audio } from "expo-av"; // 🔊 Reproductor de sonido
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  orderBy,
  query,
} from "firebase/firestore";

export default function Cocina() {
  const [orders, setOrders] = useState([]);
  const lastOrdersRef = useRef([]);
  const soundRef = useRef(null);

  // 🔊 Cargar sonido una sola vez
  useEffect(() => {
    const cargarSonido = async () => {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require("./assets/ding.mp3")
        );
        soundRef.current = sound;
        console.log("✅ Sonido cargado correctamente");
      } catch (e) {
        console.error("❌ Error cargando sonido:", e);
      }
    };

    cargarSonido();
    return () => {
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, []);

  // 🔄 Escuchar pedidos nuevos
  useEffect(() => {
    const q = query(collection(db, "ORDERS"), orderBy("updatedAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pedidos = snapshot.docs.map((d) => d.data());

      // Oculta los entregados
      const activos = pedidos.filter((p) => p.status !== "entregado");

      // Detectar pedidos nuevos
      const prevIds = new Set(lastOrdersRef.current.map((p) => p.numeroPedido));
      const nuevos = activos.filter((p) => !prevIds.has(p.numeroPedido));

      if (nuevos.length > 0) {
        console.log("🔔 Nuevo pedido recibido:", nuevos.map((n) => n.numeroPedido));
        if (Platform.OS !== "web") Vibration.vibrate(300);
        if (soundRef.current) {
          soundRef.current.replayAsync();
        }
      }

      lastOrdersRef.current = activos;
      setOrders(activos);
    });

    return () => unsubscribe();
  }, []);

  // 🟢 Cambiar estado del pedido
  const cambiarEstado = async (numeroPedido, nuevoEstado) => {
    try {
      const ref = doc(db, "ORDERS", numeroPedido);
      await updateDoc(ref, {
        status: nuevoEstado,
        updatedAt: new Date().toISOString(),
      });
      console.log(`✅ Pedido ${numeroPedido} → ${nuevoEstado}`);
    } catch (error) {
      console.error("Error actualizando estado:", error);
      Alert.alert("⚠️ Error", "No se pudo actualizar el estado.");
    }
  };

  const colorEstado = (estado) => {
    switch (estado) {
      case "pendiente":
        return "#ffcc00";
      case "en preparación":
        return "#00bfff";
      case "listo":
        return "#00ff88";
      default:
        return "#fff";
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>👨‍🍳 Panel de Cocina</Text>

        {orders.length === 0 ? (
          <Text style={styles.empty}>No hay pedidos activos.</Text>
        ) : (
          orders.map((order, index) => (
            <View key={`${order.numeroPedido}-${index}`} style={styles.card}>
              <Text style={styles.header}>
                🧾 {order.numeroPedido} | 🪑 {order.table} | 👩‍🍳 {order.waiter}
              </Text>

              <Text style={[styles.status, { color: colorEstado(order.status) }]}>
                Estado: {order.status || "pendiente"}
              </Text>

              {Array.isArray(order.cart) &&
                order.cart.map((item, i) => (
                  <Text key={`${item.id}-${i}`} style={styles.item}>
                    {item.qty}x {item.name}
                  </Text>
                ))}

              <View style={styles.btnRow}>
                {order.status === "pendiente" && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: "#00bfff" }]}
                    onPress={() =>
                      cambiarEstado(order.numeroPedido, "en preparación")
                    }
                  >
                    <Text style={styles.btnText}>🔵 Preparar</Text>
                  </TouchableOpacity>
                )}

                {order.status === "en preparación" && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: "#00ff88" }]}
                    onPress={() => cambiarEstado(order.numeroPedido, "listo")}
                  >
                    <Text style={styles.btnText}>🟢 Listo</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16 },
  title: {
    color: "white",
    fontWeight: "bold",
    fontSize: 22,
    textAlign: "center",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  header: { color: "#9cf", fontWeight: "bold", marginBottom: 4 },
  status: { fontWeight: "bold", fontSize: 15, marginBottom: 8 },
  item: { color: "white", marginLeft: 10, fontSize: 15 },
  btnRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 10,
  },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginHorizontal: 5,
  },
  btnText: { color: "#000", fontWeight: "bold" },
  empty: { color: "#aaa", textAlign: "center", marginTop: 20 },
});
