// 📄 StockPiezas.js — Control central de piezas de pollo (versión 2.0 visual + botones +/− + alerta stock bajo)
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";

export default function StockPiezas({ navigation }) {
  const [piezas, setPiezas] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);

  // 🔄 Cargar las piezas de pollo desde Firestore
  useEffect(() => {
    const cargar = async () => {
      try {
        const q = query(collection(db, "STOCK_PIEZAS"), orderBy("nombre"));
        const snap = await getDocs(q);
        if (snap.empty) {
          const piezasBase = [
            { id: "alita", nombre: "Alita", stock: 0, unidad: "und" },
            { id: "pierna", nombre: "Pierna", stock: 0, unidad: "und" },
            { id: "encuentro", nombre: "Encuentro", stock: 0, unidad: "und" },
            { id: "pecho", nombre: "Pecho", stock: 0, unidad: "und" },
          ];
          for (const p of piezasBase) {
            await setDoc(doc(db, "STOCK_PIEZAS", p.id), p);
          }
          setPiezas(piezasBase);
        } else {
          const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setPiezas(data);
        }
      } catch (error) {
        console.error("Error cargando piezas:", error);
        Alert.alert("⚠️ Error", "No se pudo cargar el stock de piezas.");
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

  // ➕ Incrementar stock
  const incrementar = (id) => {
    setPiezas((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, stock: Number(p.stock || 0) + 1 } : p
      )
    );
  };

  // ➖ Disminuir stock
  const disminuir = (id) => {
    setPiezas((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, stock: Math.max(0, Number(p.stock || 0) - 1) }
          : p
      )
    );
  };

  // 💾 Guardar cambios
  const guardarCambios = async () => {
    setGuardando(true);
    try {
      for (const p of piezas) {
        const ref = doc(db, "STOCK_PIEZAS", p.id);
        await updateDoc(ref, {
          stock: Number(p.stock) || 0,
          unidad: p.unidad || "und",
        });
      }
      Alert.alert("✅ Guardado", "El stock fue actualizado correctamente.");
    } catch (e) {
      console.error("Error guardando:", e);
      Alert.alert("⚠️ Error", "No se pudieron guardar los cambios.");
    } finally {
      setGuardando(false);
    }
  };

  // ♻️ Resetear todo el stock a 0
  const resetStock = async () => {
    Alert.alert(
      "Reiniciar stock",
      "¿Seguro que deseas poner todos los valores en 0?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, reiniciar",
          style: "destructive",
          onPress: async () => {
            try {
              for (const p of piezas) {
                const ref = doc(db, "STOCK_PIEZAS", p.id);
                await updateDoc(ref, { stock: 0 });
              }
              setPiezas((prev) => prev.map((p) => ({ ...p, stock: 0 })));
              Alert.alert("♻️ Reiniciado", "Todos los stocks se pusieron en 0.");
            } catch (e) {
              console.error("Error reiniciando stock:", e);
              Alert.alert("⚠️ Error", "No se pudo reiniciar el stock.");
            }
          },
        },
      ]
    );
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#4c5cff" size="large" />
        <Text style={{ color: "white", marginTop: 10 }}>Cargando stock...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>🍗 Control de Stock — Piezas de Pollo</Text>

        {piezas.map((p, index) => {
          const colorStock =
            p.stock <= 3 ? "#ff4c4c" : p.stock <= 8 ? "#ffd700" : "#00ff88";

          return (
            <View
              key={p.id}
              style={[
                styles.card,
                { borderLeftColor: colores[index % colores.length] },
              ]}
            >
              <Text style={styles.nombre}>{p.nombre}</Text>
              <View style={styles.row}>
                <TouchableOpacity
                  style={[styles.btnCircle, { backgroundColor: "#ff4c4c" }]}
                  onPress={() => disminuir(p.id)}
                >
                  <Text style={styles.btnCircleText}>−</Text>
                </TouchableOpacity>

                <Text style={[styles.stockText, { color: colorStock }]}>
                  {p.stock} {p.unidad}
                </Text>

                <TouchableOpacity
                  style={[styles.btnCircle, { backgroundColor: "#00bfff" }]}
                  onPress={() => incrementar(p.id)}
                >
                  <Text style={styles.btnCircleText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Botones principales */}
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#00bfff" }]}
          onPress={guardarCambios}
          disabled={guardando}
        >
          <Text style={styles.btnText}>
            {guardando ? "Guardando..." : "💾 Guardar Cambios"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
          onPress={resetStock}
        >
          <Text style={styles.btnText}>♻️ Reiniciar Stock</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: "#4c5cff" }]}
          onPress={() => navigation.navigate("ConfiguracionGeneral")}
        >
          <Text style={styles.btnText}>⬅️ Volver</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 🎨 Paleta
const colores = ["#ffb347", "#4c5cff", "#00bfff", "#00ff88"];

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16, paddingBottom: 40 },
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    borderLeftWidth: 5,
    padding: 12,
    marginBottom: 12,
  },
  nombre: { color: "white", fontWeight: "bold", fontSize: 18, marginBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 30,
  },
  stockText: {
    fontWeight: "bold",
    fontSize: 20,
    textAlign: "center",
    minWidth: 80,
  },
  btnCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  btnCircleText: { color: "white", fontSize: 26, fontWeight: "bold" },
  btn: {
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 10,
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
