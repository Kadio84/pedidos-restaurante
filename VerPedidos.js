import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Platform,
  Vibration,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { db } from "./firebaseConfig";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  updateDoc,
  setDoc,
} from "firebase/firestore";

// 🔧 Alerta compatible con móvil y web
const showConfirm = (titulo, mensaje, onConfirm) => {
  if (Platform.OS === "web") {
    const confirmado = window.confirm(`${titulo}\n\n${mensaje}`);
    if (confirmado) onConfirm();
  } else {
    Alert.alert(
      titulo,
      mensaje,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Sí", onPress: onConfirm },
      ],
      { cancelable: true }
    );
  }
};

export default function VerPedidos({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const lastStatuses = useRef({});
  const soundRef = useRef(null);

  // 🔊 Cargar sonido al iniciar
  useEffect(() => {
    const cargarSonido = async () => {
      const { sound } = await Audio.Sound.createAsync(
        require("./assets/ding.mp3")
      );
      soundRef.current = sound;
    };
    cargarSonido();
    return () => {
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, []);

  // 🔄 Escuchar cambios en Firestore
  useEffect(() => {
    const q = collection(db, "ORDERS");
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      try {
        const cloudOrders = snapshot.docs.map((d) => d.data());

        // 🔹 Guardar localmente
        await AsyncStorage.setItem("ORDERS", JSON.stringify(cloudOrders));

        // 🔹 Quitar duplicados
        const vistos = new Set();
        const unicos = cloudOrders.filter((p) => {
          if (vistos.has(p.numeroPedido)) return false;
          vistos.add(p.numeroPedido);
          return true;
        });

        // 🔹 Ordenar
        const prioridad = { pendiente: 1, "en preparación": 2, listo: 3 };
        const ordenados = unicos
          .filter((p) => p.status !== "entregado")
          .sort(
            (a, b) => (prioridad[a.status] || 99) - (prioridad[b.status] || 99)
          );

        // 🔔 Detectar cambios a "listo"
        ordenados.forEach((pedido) => {
          const prevStatus = lastStatuses.current[pedido.numeroPedido];
          if (prevStatus && prevStatus !== pedido.status) {
            if (pedido.status === "listo") {
              if (Platform.OS !== "web") Vibration.vibrate(400);
              if (soundRef.current) soundRef.current.replayAsync();
              console.log("🔔 Pedido listo:", pedido.numeroPedido);
            }
          }
          lastStatuses.current[pedido.numeroPedido] = pedido.status;
        });

        setOrders(ordenados);
        setFilteredOrders(ordenados);
      } catch (error) {
        console.error("Error sincronizando pedidos:", error);
      }
    });

    return () => unsubscribe();
  }, []);

  // 🔍 Buscar pedido y filtrar por estado
  useEffect(() => {
    const texto = busqueda.toLowerCase().trim();
    const textoNormalizado = texto.replace(/^ped[-_]?0*/i, "").replace(/\s+/g, "");

    const filtrados = orders.filter((o) => {
      const numeroPedido = (o.numeroPedido || "").toLowerCase();
      const numeroNormalizado = numeroPedido.replace(/^ped[-_]?0*/i, "").trim();
      const mesa = (o.table || "").toLowerCase();
      const mozo = (o.waiter || "").toLowerCase();
      const tienePlato = o.cart?.some((p) =>
        p.name.toLowerCase().includes(textoNormalizado)
      );

      const coincideTexto =
        !texto ||
        numeroPedido.includes(texto) ||
        numeroNormalizado.includes(textoNormalizado) ||
        mesa.includes(textoNormalizado) ||
        mozo.includes(textoNormalizado) ||
        tienePlato;

      const coincideEstado =
        filtroEstado === "todos" || o.status === filtroEstado;

      return coincideTexto && coincideEstado;
    });

    setFilteredOrders(filtrados);
  }, [busqueda, orders, filtroEstado]);

  // ✅ Confirmar entrega
  const confirmarEntrega = (numeroPedido) => {
    showConfirm(
      "Confirmar entrega",
      `¿Marcar el pedido ${numeroPedido} como entregado?`,
      () => marcarEntregado(numeroPedido)
    );
  };

  // ✅ Mover pedido a HISTORIAL y eliminar de ORDERS
  const marcarEntregado = async (numeroPedido) => {
    try {
      const pedido = orders.find((o) => o.numeroPedido === numeroPedido);
      if (!pedido) return;

      const ref = doc(db, "ORDERS", numeroPedido);
      const now = new Date().toISOString();

      await setDoc(doc(db, "HISTORIAL", numeroPedido), {
        ...pedido,
        status: "entregado",
        deliveredAt: now,
      });

      await deleteDoc(ref);

      const nuevos = orders.filter((o) => o.numeroPedido !== numeroPedido);
      await AsyncStorage.setItem("ORDERS", JSON.stringify(nuevos));
      setOrders(nuevos);
      setFilteredOrders(nuevos);

      Alert.alert(
        "✅ Pedido entregado",
        `El pedido ${numeroPedido} fue movido al historial.`
      );
    } catch (error) {
      console.error("Error moviendo pedido:", error);
      Alert.alert("⚠️ Error", "No se pudo mover el pedido al historial.");
    }
  };

  const limpiarBusqueda = () => setBusqueda("");

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>📋 Pedidos guardados</Text>

        {/* 🔍 Buscar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔎 Buscar pedido, mesa o mozo..."
            placeholderTextColor="#999"
            value={busqueda}
            onChangeText={setBusqueda}
          />
          {busqueda.length > 0 && (
            <TouchableOpacity style={styles.clearBtn} onPress={limpiarBusqueda}>
              <Text style={styles.clearText}>✖</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 🔽 Filtros */}
        <View style={styles.filterContainer}>
          {["todos", "pendiente", "en preparación", "listo"].map((estado) => (
            <TouchableOpacity
              key={estado}
              style={[
                styles.filterBtn,
                filtroEstado === estado && styles.filterBtnActive,
              ]}
              onPress={() => setFiltroEstado(estado)}
            >
              <Text
                style={[
                  styles.filterText,
                  filtroEstado === estado && styles.filterTextActive,
                ]}
              >
                {estado.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 📦 Lista */}
        {filteredOrders.length === 0 ? (
          <Text style={styles.empty}>No hay pedidos para mostrar.</Text>
        ) : (
          filteredOrders.map((order) => (
            <View key={order.numeroPedido} style={styles.card}>
              <Text style={styles.headerText}>
                🧾 {order.numeroPedido} | 🪑 {order.table} | 👩‍🍳 {order.waiter}
              </Text>

              <Text
                style={[
                  styles.status,
                  order.status === "pendiente"
                    ? styles.statusPendiente
                    : order.status === "en preparación"
                    ? styles.statusPreparacion
                    : styles.statusListo,
                ]}
              >
                🔹 Estado: {order.status || "pendiente"}
              </Text>

              <Text style={styles.total}>
                💰 Total: S/ {order.total?.toFixed(2) || "0.00"}
              </Text>

              {/* 🧾 Mostrar detalle de productos */}
              {Array.isArray(order.cart) && order.cart.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  {order.cart.map((item, i) => (
                    <Text key={`${item.id}-${i}`} style={styles.item}>
                      {item.qty}x {item.name} — S/ {item.price.toFixed(2)}
                    </Text>
                  ))}
                </View>
              )}

              <View style={styles.actions}>
                {order.status === "listo" && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: "#00ff88" }]}
                    onPress={() => confirmarEntrega(order.numeroPedido)}
                  >
                    <Text style={styles.btnText}>✅ Entregado</Text>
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

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16 },
  title: {
    color: "white",
    fontWeight: "bold",
    fontSize: 20,
    textAlign: "center",
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1d33",
    borderRadius: 8,
    marginBottom: 12,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    color: "white",
    fontSize: 15,
    paddingVertical: 8,
  },
  clearBtn: {
    backgroundColor: "#ff4c4c",
    borderRadius: 50,
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  clearText: { color: "white", fontSize: 14, fontWeight: "bold" },
  filterContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 16,
  },
  filterBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#1a1d33",
  },
  filterBtnActive: { backgroundColor: "#4c5cff" },
  filterText: { color: "#aaa", fontSize: 13 },
  filterTextActive: { color: "white", fontWeight: "bold" },
  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  headerText: { color: "#9cf", fontWeight: "bold" },
  status: { marginTop: 4, fontWeight: "bold", fontSize: 14 },
  statusPendiente: { color: "#ffcc00" },
  statusPreparacion: { color: "#00bfff" },
  statusListo: { color: "#00ff88" },
  total: { color: "#ffd700", marginTop: 6, fontWeight: "bold" },
  item: { color: "white", marginLeft: 10 },
  btn: {
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    marginTop: 8,
  },
  btnText: { color: "black", fontWeight: "bold" },
  empty: { color: "#aaa", textAlign: "center", marginTop: 20 },
});
