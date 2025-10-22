// 📄 VerPedidos.js — versión con botón Cancelar Pedido y Entregado + hora/fecha visible
import React, { useEffect, useState, useRef } from "react";
import {  View,  Text,  StyleSheet,  TouchableOpacity,  ScrollView,  Alert,  TextInput,  Platform,  Vibration,} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { db } from "./firebaseConfig";
import {  collection,  deleteDoc,  doc,  getDocs,getDoc,  onSnapshot,  updateDoc,  setDoc,} from "firebase/firestore";

// 🕒 Formatear hora y fecha
function formatHora(iso) {
  if (!iso) return "";
  const f = new Date(iso);
  const hora = f.toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const fecha = `${String(f.getDate()).padStart(2, "0")}/${String(
    f.getMonth() + 1
  ).padStart(2, "0")}/${f.getFullYear()}`;
  return `${hora} — ${fecha}`;
}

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

  // 🔄 Escuchar cambios en Firestore (ordenados por hora más reciente)
  useEffect(() => {
    const q = collection(db, "ORDERS");
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      try {
        const cloudOrders = snapshot.docs.map((d) => d.data());
        await AsyncStorage.setItem("ORDERS", JSON.stringify(cloudOrders));

        const vistos = new Set();
        const unicos = cloudOrders.filter((p) => {
          if (vistos.has(p.numeroPedido)) return false;
          vistos.add(p.numeroPedido);
          return true;
        });

        const prioridad = { pendiente: 1, "en preparación": 2, listo: 3 };
        const ordenados = unicos
          .filter((p) => p.status !== "entregado")
          .sort((a, b) => {
            const pa = prioridad[a.status] || 99;
            const pb = prioridad[b.status] || 99;
            // 🕒 ordenar además por hora (más nuevos primero)
            const ta = new Date(b.updatedAt || b.createdAt || 0);
            const tb = new Date(a.updatedAt || a.createdAt || 0);
            return pa - pb || ta - tb;
          });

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

      // 🔁 Restaurar stock de los productos cancelados
      try {
        const colName = pedido.table === "DELIVERY" ? "MENU" : "MENU"; // puedes ajustar si usas MENU_DOMINGO
      for (const item of pedido.cart) {
        const ref = doc(db, colName, item.id);
        const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        const nuevoStock = (data.stock || 0) + (item.qty || 0);
      await updateDoc(ref, { stock: nuevoStock });
    }
  }
} catch (e) {
  console.error("Error restaurando stock cancelado:", e);
}

      await deleteDoc(ref);

      const nuevos = orders.filter((o) => o.numeroPedido !== numeroPedido);
      await AsyncStorage.setItem("ORDERS", JSON.stringify(nuevos));
      setOrders(nuevos);
      setFilteredOrders(nuevos);

      Alert.alert("✅ Pedido entregado", `El pedido ${numeroPedido} fue movido al historial.`);
    } catch (error) {
      console.error("Error moviendo pedido:", error);
      Alert.alert("⚠️ Error", "No se pudo mover el pedido al historial.");
    }
  };

  // ❌ Cancelar pedido (solo si está pendiente)
const cancelarPedido = async (numeroPedido) => {
  const pedido = orders.find((o) => o.numeroPedido === numeroPedido);
  if (!pedido) return;

  if (pedido.status !== "pendiente") {
    Alert.alert("⚠️ No permitido", "Solo puedes cancelar pedidos pendientes.");
    return;
  }

  showConfirm(
    "Cancelar pedido",
    `¿Estás seguro de cancelar el pedido ${numeroPedido}?`,
    async () => {
      try {
        const ref = doc(db, "ORDERS", numeroPedido);
        const now = new Date().toISOString();

        // 🧾 Mover al historial
        await setDoc(doc(db, "HISTORIAL", numeroPedido), {
          ...pedido,
          status: "cancelado",
          canceledAt: now,
        });

        await deleteDoc(ref);

       // 🔁 Restaurar stock (platos normales y piezas de broaster)
try {
  for (const item of pedido.cart || []) {
    // 1️⃣ Si el plato es de broaster / mostribroster / salchibroster
    if (["Broaster", "Mostribroster", "Salchibroster"].includes(item.category)) {
      const lower = item.name.toLowerCase();
      let pieza = "";
      if (lower.includes("alita")) pieza = "alita";
      else if (lower.includes("pierna")) pieza = "pierna";
      else if (lower.includes("encuentro")) pieza = "encuentro";
      else if (lower.includes("pecho")) pieza = "pecho";

      if (pieza) {
        const refPieza = doc(db, "STOCK_PIEZAS", pieza);
        const snapPieza = await getDoc(refPieza);
        if (snapPieza.exists()) {
          const data = snapPieza.data();
          const nuevoStock = (data.stock || 0) + (item.qty || 0);
          await updateDoc(refPieza, { stock: nuevoStock });
        }
      }
    } else {
      // 2️⃣ Caso general: platos del menú
      const colName = "MENU";
      const refItem = doc(db, colName, item.id);
      const snap = await getDoc(refItem);
      if (snap.exists()) {
        const data = snap.data();
        const nuevoStock = (data.stock || 0) + (item.qty || 0);
        await updateDoc(refItem, { stock: nuevoStock });
      }
    }
  }
} catch (e) {
  console.error("Error devolviendo stock:", e);
}


        const nuevos = orders.filter((o) => o.numeroPedido !== numeroPedido);
        await AsyncStorage.setItem("ORDERS", JSON.stringify(nuevos));
        setOrders(nuevos);
        setFilteredOrders(nuevos);

        Alert.alert("❌ Pedido cancelado", `El pedido ${numeroPedido} fue cancelado y el stock restaurado.`);
      } catch (error) {
        console.error("Error cancelando pedido:", error);
        Alert.alert("⚠️ Error", "No se pudo cancelar el pedido.");
      }
    }
  );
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

              {/* 🕒 Hora y fecha */}
              <Text style={styles.hora}>
                🕒 {formatHora(order.updatedAt || order.createdAt)}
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
                {(order.status === "pendiente" ||
                  order.status === "en preparación") && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: "#4c5cff" }]}
                    onPress={() =>
                      navigation.navigate("Pedidos", { pedidoEditar: order })
                    }
                  >
                    <Text style={[styles.btnText, { color: "white" }]}>
                      ✏️ Editar
                    </Text>
                  </TouchableOpacity>
                )}

                {(order.status === "pendiente" ||
                  order.status === "en preparación") && (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
                    onPress={() => cancelarPedido(order.numeroPedido)}
                  >
                    <Text style={[styles.btnText, { color: "white" }]}>
                      ❌ Cancelar
                    </Text>
                  </TouchableOpacity>
                )}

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
  hora: {
    color: "#bbb",
    fontSize: 13,
    fontStyle: "italic",
    marginTop: 2,
  },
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
