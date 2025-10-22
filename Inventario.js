// 📄 Inventario.js — versión con orden fijo de categorías y estilo unificado
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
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
  query,
  orderBy,
} from "firebase/firestore";


export default function Inventario({ navigation }) {
  const [productos, setProductos] = useState([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [loading, setLoading] = useState(true);

  const ORDEN_FIJO = [
    
    "Salchipapa",
    "Hamburguesas",
    "Chaufa y adicionales",
    "Adicionales",
    "Bebidas",
    "Bebidas calientes",
  ];

  // 🔄 Cargar productos del menú
  useEffect(() => {
    const cargar = async () => {
      try {
        const q = query(collection(db, "MENU"), orderBy("category"));
        const snap = await getDocs(q);
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setProductos(data);

        // Selecciona la primera categoría válida al inicio
        const primeraCat =
          ORDEN_FIJO.find((cat) =>
            data.some((p) => (p.category || "") === cat)
          ) || "Broaster";
        setCategoriaSeleccionada(primeraCat);
      } catch (e) {
        console.error("Error cargando inventario:", e);
        Alert.alert("Error", "No se pudo cargar el inventario.");
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  // 🧮 Calcular margen por producto
  const calcularMargen = (price, cost) => {
    if (!cost || cost === 0) return 0;
    return (((price - cost) / cost) * 100).toFixed(1);
  };

  // 💾 Guardar cambios
  const guardarCambios = async () => {
    setGuardando(true);
    try {
      await Promise.all(
        productos.map((p) =>
          updateDoc(doc(db, "MENU", p.id), {
            stock: Number(p.stock) || 0,
            price: Number(p.price) || 0,
            cost: Number(p.cost) || 0,
          })
        )
      );
      Alert.alert("✅ Inventario actualizado", "Los cambios fueron guardados.");
    } catch (error) {
      console.error("Error guardando inventario:", error);
      Alert.alert("⚠️ Error", "No se pudo guardar el inventario.");
    } finally {
      setGuardando(false);
    }
  };

  // 🔍 Filtrar productos según categoría seleccionada
  const filtrados = productos.filter(
    (p) =>
      (categoriaSeleccionada === "" && p.category) ||
      p.category === categoriaSeleccionada
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color="#4c5cff" size="large" />
        <Text style={{ color: "white", marginTop: 10 }}>
          Cargando inventario...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>📦 Inventario y Rentabilidad</Text>

        {/* 🟦 Barra de categorías */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriasScroll}
        >
          {ORDEN_FIJO.filter((cat) =>
            productos.some((p) => p.category === cat)
          ).map((cat, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setCategoriaSeleccionada(cat)}
              style={[
                styles.categoriaBtn,
                categoriaSeleccionada === cat && styles.categoriaBtnActiva,
              ]}
              activeOpacity={0.9}
            >
              <Text
                style={[
                  styles.categoriaText,
                  categoriaSeleccionada === cat && styles.categoriaTextActiva,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 📋 Lista de productos */}
        {filtrados.map((p) => (
          <View key={p.id} style={styles.card}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.category}>{p.category}</Text>

            <View style={styles.row}>
              <Text style={styles.label}>💰 Precio:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={String(p.price ?? "")}
                onChangeText={(v) =>
                  setProductos((prev) =>
                    prev.map((x) => (x.id === p.id ? { ...x, price: v } : x))
                  )
                }
              />
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>💵 Costo:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={String(p.cost ?? "")}
                onChangeText={(v) =>
                  setProductos((prev) =>
                    prev.map((x) => (x.id === p.id ? { ...x, cost: v } : x))
                  )
                }
              />
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>📦 Stock:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={String(p.stock ?? "")}
                onChangeText={(v) =>
                  setProductos((prev) =>
                    prev.map((x) => (x.id === p.id ? { ...x, stock: v } : x))
                  )
                }
              />
            </View>

            <Text style={styles.margin}>
              🧮 Margen:{" "}
              <Text
                style={{
                  color:
                    p.cost > 0
                      ? p.price - p.cost > 0
                        ? "#00ff88"
                        : "#ff4c4c"
                      : "#ccc",
                }}
              >
                {p.cost > 0 ? calcularMargen(p.price, p.cost) + "%" : "—"}
              </Text>
            </Text>
          </View>
        ))}

        {/* 💾 Botones */}
        <TouchableOpacity
          style={[
            styles.saveBtn,
            guardando && { opacity: 0.5, backgroundColor: "#888" },
          ]}
          onPress={guardarCambios}
          disabled={guardando}
        >
          <Text style={styles.saveText}>
            {guardando ? "Guardando..." : "💾 Guardar Cambios"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: "#4c5cff" }]}
          onPress={() => navigation.navigate("ConfiguracionGeneral")}
        >
          <Text style={styles.saveText}>⬅️ Volver</Text>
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
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  categoriasScroll: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  categoriaBtn: {
    backgroundColor: "#1e2238",
    borderRadius: 14,
    height: 48,
    minWidth: 120,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 5,
    paddingHorizontal: 20,
  },
  categoriaBtnActiva: { backgroundColor: "#4c5cff", transform: [{ scale: 1.05 }] },
  categoriaText: { color: "#ccc", fontWeight: "bold", fontSize: 15 },
  categoriaTextActiva: { color: "white", fontSize: 16 },

  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  name: { color: "white", fontWeight: "bold", fontSize: 16 },
  category: { color: "#9cf", marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  label: { color: "#ccc", width: 80 },
  input: {
    flex: 1,
    backgroundColor: "#0b0d22",
    color: "white",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 14,
  },
  margin: { color: "#ccc", fontStyle: "italic", marginTop: 6 },
  saveBtn: {
    backgroundColor: "#00bfff",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 10,
  },
  saveText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
