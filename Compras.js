// 📄 Compras.js — registro rápido de compras de pollo con despiece automático
import React, { useState, useEffect } from "react";
import {  View,  Text,  TextInput,  TouchableOpacity,  Alert,  ScrollView,  StyleSheet,  ActivityIndicator,} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import {collection,addDoc,serverTimestamp,updateDoc,doc,increment,getDocs,setDoc,query,orderBy,} from "firebase/firestore";

export default function Compras({ navigation }) {
  const [cantidadPollos, setCantidadPollos] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [stockPiezas, setStockPiezas] = useState([]);
  const [cargando, setCargando] = useState(true);

  // 🔄 Cargar stock actual de piezas (para mostrar resumen visual)
  const cargarStockPiezas = async () => {
    try {
      const q = query(collection(db, "STOCK_PIEZAS"), orderBy("nombre"));
      const snap = await getDocs(q);

      // Si no existe la colección, la creamos automáticamente
      if (snap.empty) {
        const base = [
          { id: "alita", nombre: "Alita", stock: 0, unidad: "und" },
          { id: "pierna", nombre: "Pierna", stock: 0, unidad: "und" },
          { id: "encuentro", nombre: "Encuentro", stock: 0, unidad: "und" },
          { id: "pecho", nombre: "Pecho", stock: 0, unidad: "und" },
        ];
        for (const p of base) {
          await setDoc(doc(db, "STOCK_PIEZAS", p.id), p);
        }
        setStockPiezas(base);
      } else {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setStockPiezas(data);
      }
    } catch (err) {
      console.error("Error cargando stock:", err);
      Alert.alert("⚠️ Error", "No se pudo cargar el stock de piezas.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarStockPiezas();
  }, []);

  // 🧩 Función: despiece automático de pollos comprados
  async function despiecePollo(cantidad) {
    const piezasPorPollo = {
      alita: 2,
      pierna: 2,
      encuentro: 2,
      pecho: 4,
    };

    for (const [pieza, factor] of Object.entries(piezasPorPollo)) {
      const total = cantidad * factor;
      const ref = doc(db, "STOCK_PIEZAS", pieza);
      await updateDoc(ref, { stock: increment(total) });
    }
  }

  // 💾 Guardar compra
  const guardarCompra = async () => {
    if (!cantidadPollos.trim()) {
      Alert.alert("⚠️ Faltan datos", "Ingresa la cantidad de pollos comprados.");
      return;
    }

    const cant = Number(cantidadPollos);
    if (isNaN(cant) || cant <= 0) {
      Alert.alert("⚠️ Cantidad inválida", "Ingresa un número válido de pollos.");
      return;
    }

    setGuardando(true);
    try {
      // 📘 Guardar registro básico de compra (solo cantidad y fecha)
      await addDoc(collection(db, "COMPRAS"), {
        cantidadPollos: cant,
        fecha: serverTimestamp(),
      });

      // 🧩 Actualizar el stock de piezas automáticamente
      await despiecePollo(cant);

      Alert.alert(
        "✅ Compra registrada",
        `${cant} pollos añadidos.\nEl stock de piezas fue actualizado correctamente.`
      );

      // 🔄 Recargar el resumen visual
      await cargarStockPiezas();

      // 🔁 Limpiar formulario
      setCantidadPollos("");
    } catch (error) {
      console.error("Error guardando compra:", error);
      Alert.alert("⚠️ Error", "No se pudo registrar la compra.");
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#4c5cff" size="large" />
        <Text style={{ color: "white", marginTop: 10 }}>
          Cargando stock de piezas...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>📦 Registro de Compras — Pollo Entero</Text>

        {/* 🧾 Formulario */}
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Cantidad de pollos comprados"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={cantidadPollos}
            onChangeText={setCantidadPollos}
          />

          <TouchableOpacity
            style={[
              styles.btnGuardar,
              guardando && { opacity: 0.6, backgroundColor: "#888" },
            ]}
            onPress={guardarCompra}
            disabled={guardando}
          >
            <Text style={styles.btnText}>
              {guardando ? "Guardando..." : "💾 Registrar compra"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 📊 Panel de Stock actual */}
        <View style={styles.panelStock}>
          <Text style={styles.panelTitle}>📦 Stock Actual de Piezas</Text>
          {stockPiezas.map((p, i) => (
            <View key={p.id} style={styles.stockRow}>
              <Text
                style={[styles.stockText, { color: colores[i % colores.length] }]}
              >
                {p.nombre}:
              </Text>
              <Text style={styles.stockValue}>{p.stock} und</Text>
            </View>
          ))}
        </View>

        {/* 🔙 Volver */}
        <TouchableOpacity
          style={[styles.btnVolver, { backgroundColor: "#4c5cff" }]}
          onPress={() => navigation.navigate("ConfiguracionGeneral")}
        >
          <Text style={styles.btnText}>⬅️ Volver</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Colores
const colores = ["#ffb347", "#4c5cff", "#00bfff", "#00ff88"];

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16, paddingBottom: 50 },
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  form: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#0b0d22",
    color: "white",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    textAlign: "center",
    fontSize: 16,
  },
  btnGuardar: {
    backgroundColor: "#00bfff",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
  panelStock: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  panelTitle: {
    color: "#9cf",
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 8,
  },
  stockRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4,
  },
  stockText: { color: "white", fontSize: 16, fontWeight: "bold" },
  stockValue: { color: "#fff", fontSize: 16 },
  btnVolver: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 8,
  },
});
