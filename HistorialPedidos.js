// 📄 HistorialPedidos.js — versión híbrida (solo hoy + búsqueda + filtro por fecha)
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { db } from "./firebaseConfig";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";

export default function HistorialPedidos({ navigation }) {
  const [pedidos, setPedidos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [fechaInicio, setFechaInicio] = useState(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return hoy;
  });
  const [fechaFin, setFechaFin] = useState(() => {
    const hoy = new Date();
    hoy.setHours(23, 59, 59, 999);
    return hoy;
  });
  const [mostrarFechaInicio, setMostrarFechaInicio] = useState(false);
  const [mostrarFechaFin, setMostrarFechaFin] = useState(false);
  const [total, setTotal] = useState(0);

  // 🔄 Cargar pedidos entregados desde Firestore (por fecha o búsqueda)
  useEffect(() => {
    let q;

    // Si hay texto en búsqueda → mostrar todo el historial (sin límite de fechas)
    if (busqueda.trim() !== "") {
      q = query(collection(db, "HISTORIAL"), orderBy("deliveredAt", "desc"));
    } else {
      // Si no hay búsqueda → mostrar solo los pedidos dentro del rango (por defecto: hoy)
      const inicio = new Date(fechaInicio);
      inicio.setHours(0, 0, 0, 0);
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59, 999);

      q = query(
        collection(db, "HISTORIAL"),
        where("deliveredAt", ">=", inicio.toISOString()),
        where("deliveredAt", "<=", fin.toISOString()),
        orderBy("deliveredAt", "desc")
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((d) => d.data());
      setPedidos(data);

      const totalVentas = data.reduce((sum, p) => sum + (p.total || 0), 0);
      setTotal(totalVentas);
    });

    return () => unsubscribe();
  }, [fechaInicio, fechaFin, busqueda]);

  // 🔍 Filtrar búsqueda dentro de los pedidos cargados
  const filtrados = pedidos.filter((p) => {
    const texto = busqueda.toLowerCase();
    return (
      p.numeroPedido?.toLowerCase().includes(texto) ||
      p.table?.toLowerCase().includes(texto) ||
      p.waiter?.toLowerCase().includes(texto)
    );
  });

  const limpiarBusqueda = () => setBusqueda("");

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>📜 Historial de Pedidos Entregados</Text>

        {/* 🔍 Buscar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="🔎 Buscar por número, mesa o mozo..."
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

        {/* 📅 Filtros de fecha */}
        {busqueda.trim() === "" && (
          <View style={styles.dateRow}>
            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setMostrarFechaInicio(true)}
            >
              <Text style={styles.dateText}>
                🗓️ Desde: {fechaInicio.toLocaleDateString()}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setMostrarFechaFin(true)}
            >
              <Text style={styles.dateText}>
                📆 Hasta: {fechaFin.toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {mostrarFechaInicio && (
          <DateTimePicker
            value={fechaInicio}
            mode="date"
            onChange={(e, date) => {
              setMostrarFechaInicio(false);
              if (date) setFechaInicio(date);
            }}
          />
        )}

        {mostrarFechaFin && (
          <DateTimePicker
            value={fechaFin}
            mode="date"
            onChange={(e, date) => {
              setMostrarFechaFin(false);
              if (date) setFechaFin(date);
            }}
          />
        )}

        {/* 💰 Totales */}
        <Text style={styles.summary}>
          📅 Pedidos: {filtrados.length} — 💰 Total vendido: S/ {total.toFixed(2)}
        </Text>

        {/* 📦 Lista de pedidos */}
        {filtrados.length === 0 ? (
          <Text style={styles.empty}>
            No hay pedidos entregados en este rango de fechas.
          </Text>
        ) : (
          filtrados.map((p, i) => (
            <View key={`${p.numeroPedido}-${i}`} style={styles.card}>
              <Text style={styles.header}>
                🧾 {p.numeroPedido} | 🪑 {p.table} | 👨‍🍳 {p.waiter}
              </Text>
              <Text style={styles.date}>
                🕒{" "}
                {p.deliveredAt
                  ? new Date(p.deliveredAt).toLocaleString()
                  : "Sin fecha"}
              </Text>
              <Text style={styles.totalPedido}>
                💵 Total: S/ {p.total?.toFixed(2) || "0.00"}
              </Text>

              {Array.isArray(p.cart) &&
                p.cart.map((item, j) => (
                  <Text key={j} style={styles.item}>
                    {item.qty}x {item.name} — S/ {item.price.toFixed(2)}
                  </Text>
                ))}
            </View>
          ))
        )}

        {/* 🔙 Volver */}
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#4c5cff", marginTop: 10 }]}
          onPress={() => navigation.navigate("SeleccionMesa")}
        >
          <Text style={styles.btnText}>⬅️ Volver</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16, paddingBottom: 40 },
  title: {
    color: "white",
    fontWeight: "bold",
    fontSize: 20,
    marginBottom: 12,
    textAlign: "center",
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
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  dateBtn: {
    backgroundColor: "#1a1d33",
    borderRadius: 8,
    padding: 8,
    flex: 1,
    marginHorizontal: 4,
  },
  dateText: { color: "#9cf", fontSize: 14, textAlign: "center" },
  summary: {
    color: "#ffd700",
    fontWeight: "bold",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  header: { color: "#9cf", fontWeight: "bold", marginBottom: 4 },
  date: { color: "#aaa", fontSize: 12, marginBottom: 4 },
  totalPedido: { color: "#00ff88", fontWeight: "bold", marginBottom: 6 },
  item: { color: "white", marginLeft: 10 },
  btn: {
    backgroundColor: "#ff4c4c",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "bold" },
  empty: { color: "#aaa", textAlign: "center", marginTop: 20 },
});
