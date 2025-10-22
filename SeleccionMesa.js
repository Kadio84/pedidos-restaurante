// 📄 SeleccionMesa.js — versión moderna con botón Delivery arriba
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import { collection, onSnapshot, query } from "firebase/firestore";

export default function SeleccionMesa({ navigation }) {
  const [mesas, setMesas] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState({});
  const [usuario, setUsuario] = useState(null);

  // 🧠 Cargar usuario logueado
  useEffect(() => {
    const cargarUsuario = async () => {
      const data = await AsyncStorage.getItem("USUARIO_ACTUAL");
      if (data) setUsuario(JSON.parse(data));
    };
    cargarUsuario();
  }, []);

  // 🔄 Escuchar cambios de mesas desde Firestore
  useEffect(() => {
    const q = query(collection(db, "CONFIG"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.forEach((doc) => {
        if (doc.id === "GENERAL") {
          const data = doc.data();
          setMesas(data.mesas || []);
        }
      });
    });
    return unsubscribe;
  }, []);

  // 🔄 Escuchar pedidos activos
  useEffect(() => {
    const q = query(collection(db, "ORDERS"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const activos = {};
      snapshot.forEach((d) => {
        const p = d.data();
        if (p.status !== "entregado") {
          activos[p.table] = p.status;
        }
      });
      setPedidosActivos(activos);
    });
    return unsubscribe;
  }, []);

  const seleccionarMesa = (mesa) => {
    const estado = pedidosActivos[mesa];
    if (estado && estado !== "entregado") {
      Alert.alert(
        "🟥 Mesa ocupada",
        `La ${mesa} ya tiene un pedido activo.`,
        [
          {
            text: "📋 Ver Pedido",
            onPress: () =>
              navigation.navigate("VerPedidos", { filtroMesa: mesa }),
          },
          {
            text: "➕ Nuevo Pedido",
            onPress: () =>
              navigation.navigate("Pedidos", {
                mesa,
                mozo: usuario?.nombre || "Desconocido",
              }),
          },
          { text: "Cancelar", style: "cancel" },
        ]
      );
    } else {
      navigation.navigate("Pedidos", {
        mesa,
        mozo: usuario?.nombre || "Desconocido",
      });
    }
  };

  const cerrarSesion = async (navigation) => {
    Alert.alert("Cerrar sesión", "¿Seguro que deseas salir del sistema?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sí, salir",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("USUARIO_ACTUAL");
          navigation.replace("LoginUsuarios");
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* 👨‍🍳 Mozo activo */}
        {usuario && (
          <Text style={styles.mozo}>👨‍🍳 Mozo: {usuario.nombre}</Text>
        )}

        {/* 🛵 Botón Delivery arriba */}
        <View style={{ alignItems: "center", marginBottom: 20 }}>
          <TouchableOpacity
            style={styles.deliveryBtn}
            onPress={() => navigation.navigate("Delivery")}
          >
            <Text style={styles.deliveryText}>🛵 Pedido Delivery</Text>
          </TouchableOpacity>
        </View>

        {/* 🪑 Mesas */}
        <View style={styles.grid}>
          {mesas.map((mesa, i) => {
            const ocupada = pedidosActivos[mesa];
            return (
              <TouchableOpacity
                key={`${mesa}-${i}`}
                style={[
                  styles.card,
                  { backgroundColor: ocupada ? "#ff4c4c" : "#00c853" },
                ]}
                onPress={() => seleccionarMesa(mesa)}
              >
                <Text style={styles.text}>{mesa}</Text>
                <Text style={styles.subtext}>
                  {ocupada ? "Ocupada" : "Libre"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ⚙️ Configuración y salida */}
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#4c5cff" }]}
          onPress={() => navigation.navigate("ConfiguracionGeneral")}
        >
          <Text style={styles.btnText}>⚙️ Configuración</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
          onPress={() => cerrarSesion(navigation)}
        >
          <Text style={styles.btnText}>🚪 Salir</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: {
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "white",
    fontWeight: "bold",
    fontSize: 22,
    marginBottom: 4,
    textAlign: "center",
  },
  mozo: {
    color: "#9cf",
    marginBottom: 20,
    fontSize: 16,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  card: {
    width: "40%",
    height: 100,
    margin: 10,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  text: {
    color: "white",
    fontWeight: "bold",
    fontSize: 22,
  },
  subtext: {
    color: "#eee",
    fontSize: 14,
  },
  btn: {
    marginTop: 30,
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    width: "80%",
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
  deliveryBtn: {
    backgroundColor: "#4c5cff",
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    width: "85%",
  },
  deliveryText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});
