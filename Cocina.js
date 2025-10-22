// 📄 Cocina.js — versión con hora visible, stock de piezas y alertas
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
import { Audio } from "expo-av";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { db } from "./firebaseConfig";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  orderBy,
  query,
} from "firebase/firestore";

export default function Cocina({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [filtro, setFiltro] = useState("todos");
  const [stockPiezas, setStockPiezas] = useState({});
  const lastOrdersRef = useRef([]);
  const soundRef = useRef(null);

  // 🕒 Formatear hora
  const formatHora = (iso) => {
    if (!iso) return "";
    const fecha = new Date(iso);
    return (
      fecha.toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }) +
      ` — ${fecha.getDate().toString().padStart(2, "0")}/${(fecha.getMonth() + 1)
        .toString()
        .padStart(2, "0")}/${fecha.getFullYear()}`
    );
  };

  // 🔊 Cargar sonido
  useEffect(() => {
    const cargarSonido = async () => {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require("./assets/ding.mp3")
        );
        soundRef.current = sound;
      } catch (e) {
        console.error("❌ Error cargando sonido:", e);
      }
    };
    cargarSonido();
    return () => {
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, []);

  // 🔄 Escuchar pedidos en tiempo real
  useEffect(() => {
    const q = query(collection(db, "ORDERS"), orderBy("updatedAt", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pedidos = snapshot.docs.map((d) => d.data());
      const activos = pedidos.filter(
        (p) =>
          p.status === "pendiente" ||
          p.status === "en preparación" ||
          p.status === "listo"
      );

      // Detectar nuevos pedidos
      const prevIds = new Set(lastOrdersRef.current.map((p) => p.numeroPedido));
      const nuevos = activos.filter((p) => !prevIds.has(p.numeroPedido));

      if (nuevos.length > 0) {
        if (Platform.OS !== "web") Vibration.vibrate(300);
        if (soundRef.current) soundRef.current.replayAsync();
      }

      lastOrdersRef.current = activos;
      setOrders(activos);
    });

    return () => unsubscribe();
  }, []);

  // 🔄 Escuchar stock de piezas en tiempo real
  useEffect(() => {
    const q = query(collection(db, "STOCK_PIEZAS"));
    const unsub = onSnapshot(q, (snap) => {
      const piezas = {};
      snap.forEach((doc) => {
        piezas[doc.id] = doc.data().stock || 0;
      });
      setStockPiezas(piezas);
    });
    return () => unsub();
  }, []);

  // 🧠 Cargar usuario logueado
  useEffect(() => {
    const cargarUsuario = async () => {
      const user = await AsyncStorage.getItem("USUARIO_ACTUAL");
      if (user) setUsuario(JSON.parse(user));
    };
    cargarUsuario();
  }, []);

  // 🟢 Cambiar estado del pedido
  const cambiarEstado = async (numeroPedido, nuevoEstado) => {
    try {
      const ref = doc(db, "ORDERS", numeroPedido);
      await updateDoc(ref, {
        status: nuevoEstado,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      Alert.alert("⚠️ Error", "No se pudo actualizar el estado.");
    }
  };

  // 🎨 Colores según estado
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

  // 🚪 Cerrar sesión
  const cerrarSesion = async () => {
    Alert.alert(
      "Cerrar sesión",
      "¿Deseas cerrar tu sesión?",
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
      ],
      { cancelable: true }
    );
  };

  // 🧮 Filtrar pedidos
  const pedidosFiltrados = orders.filter((p) => {
    const tipo = (p.table || "").toLowerCase();
    if (filtro === "delivery") return tipo === "delivery";
    if (filtro === "mesas") return tipo !== "delivery";
    return true;
  });

  const pedidosEnProceso = pedidosFiltrados.length;

  // 🎨 Color según nivel de stock
  const colorStock = (valor) => {
    if (valor <= 0) return "#ff4c4c"; // rojo
    if (valor <= 2) return "#ffcc00"; // amarillo
    return "#00ff88"; // verde
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* 🔝 Encabezado */}
      <View style={styles.header}>
        <Text style={styles.title}>👨‍🍳 Panel de Cocina</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={cerrarSesion}>
          <Text style={styles.logoutText}>📴 Salir</Text>
        </TouchableOpacity>
      </View>

      {/* 🍗 Panel de stock */}
      <View style={styles.stockPanel}>
        <Text style={styles.stockTitle}>🍗 Stock Piezas</Text>
        <Text style={styles.stockText}>
          Alita:{" "}
          <Text style={{ color: colorStock(stockPiezas.alita) }}>
            {stockPiezas.alita ?? 0}
          </Text>{" "}
          | Pierna:{" "}
          <Text style={{ color: colorStock(stockPiezas.pierna) }}>
            {stockPiezas.pierna ?? 0}
          </Text>{" "}
          | Encuentro:{" "}
          <Text style={{ color: colorStock(stockPiezas.encuentro) }}>
            {stockPiezas.encuentro ?? 0}
          </Text>{" "}
          | Pecho:{" "}
          <Text style={{ color: colorStock(stockPiezas.pecho) }}>
            {stockPiezas.pecho ?? 0}
          </Text>
        </Text>
      </View>

      {usuario && (
        <>
          <Text style={styles.subtitle}>Bienvenido, {usuario.nombre}</Text>
          <Text style={styles.count}>
            {pedidosEnProceso}{" "}
            {pedidosEnProceso === 1
              ? "pedido en proceso"
              : "pedidos en proceso"}
          </Text>
        </>
      )}

      {/* 🧭 Filtros */}
      <View style={styles.filterRow}>
        {["todos", "mesas", "delivery"].map((tipo) => (
          <TouchableOpacity
            key={tipo}
            onPress={() => setFiltro(tipo)}
            style={[
              styles.filterBtn,
              filtro === tipo && styles.filterBtnActivo,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filtro === tipo && styles.filterTextActivo,
              ]}
            >
              {tipo === "todos"
                ? "📋 Todos"
                : tipo === "mesas"
                ? "🪑 Mesas"
                : "🛵 Delivery"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 📦 Lista de pedidos */}
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {pedidosFiltrados.length === 0 ? (
          <Text style={styles.empty}>No hay pedidos pendientes.</Text>
        ) : (
          pedidosFiltrados.map((order, index) => {
            const esDelivery = order.table === "DELIVERY";
            return (
              <View
                key={`${order.numeroPedido}-${index}`}
                style={[
                  styles.card,
                  esDelivery && { borderColor: "#4c5cff", borderWidth: 2 },
                ]}
              >
                <Text style={styles.headerPedido}>
                  {esDelivery ? "🛵 Delivery" : `🪑 ${order.table}`} | 🧾{" "}
                  {order.numeroPedido}
                </Text>

                <Text style={styles.subheader}>
                  👨‍🍳 {order.waiter} | Estado:{" "}
                  <Text style={{ color: colorEstado(order.status) }}>
                    {order.status || "pendiente"}
                  </Text>
                </Text>

                <Text style={styles.horaText}>
                  🕒 {formatHora(order.updatedAt)}
                </Text>

                {Array.isArray(order.cart) &&
                  order.cart.map((item, i) => (
                    <View key={`${item.id}-${i}`} style={styles.itemRow}>
                      <Text style={styles.itemQty}>{item.qty}x</Text>
                      <Text style={styles.itemName}>{item.name}</Text>
                      {item.category && (
                        <Text style={styles.category}>— {item.category}</Text>
                      )}
                    </View>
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
                      onPress={() =>
                        cambiarEstado(order.numeroPedido, "listo")
                      }
                    >
                      <Text style={styles.btnText}>🟢 Listo</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1a2347",
  },
  title: { color: "white", fontWeight: "bold", fontSize: 18 },
  logoutBtn: {
    backgroundColor: "#ff4c4c",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  logoutText: { color: "white", fontWeight: "bold", fontSize: 14 },
  stockPanel: {
    backgroundColor: "#1a1d33",
    marginHorizontal: 12,
    borderRadius: 10,
    padding: 10,
    marginTop: 6,
    marginBottom: 8,
  },
  stockTitle: { color: "#9cf", fontWeight: "bold", fontSize: 15, marginBottom: 4 },
  stockText: { color: "white", fontSize: 14 },
  subtitle: {
    color: "#9cf",
    textAlign: "center",
    marginTop: 6,
    fontSize: 16,
  },
  count: {
    color: "#4c9cff",
    textAlign: "center",
    marginBottom: 10,
    fontWeight: "bold",
    fontSize: 16,
  },
  horaText: { color: "#bbb", fontSize: 13, fontStyle: "italic", marginBottom: 4 },
  filterRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 6,
  },
  filterBtn: {
    backgroundColor: "#1a1d33",
    borderRadius: 8,
    marginHorizontal: 5,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  filterBtnActivo: { backgroundColor: "#4c5cff" },
  filterText: { color: "#ccc", fontWeight: "bold" },
  filterTextActivo: { color: "white" },
  scrollContainer: { padding: 16 },
  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  headerPedido: { color: "#fff", fontWeight: "bold", fontSize: 17 },
  subheader: { color: "#9cf", marginBottom: 3 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    marginLeft: 6,
  },
  itemQty: { color: "#fff", fontWeight: "bold", marginRight: 6, fontSize: 16 },
  itemName: { color: "white", fontSize: 16, flex: 1 },
  category: { color: "#00c6ff", fontStyle: "italic", marginLeft: 8, fontSize: 15 },
  total: {
    color: "#fff",
    fontWeight: "bold",
    marginTop: 10,
    textAlign: "right",
    fontSize: 16,
  },
  btnRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 12,
  },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginHorizontal: 5,
  },
  btnText: { color: "#000", fontWeight: "bold", fontSize: 15 },
  empty: { color: "#aaa", textAlign: "center", marginTop: 20 },
});
