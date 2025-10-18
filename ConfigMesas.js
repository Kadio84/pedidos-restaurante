// 📄 ConfigMesas.js — administración de mesas con edición y eliminación
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { db } from "./firebaseConfig";
import { doc, getDoc, setDoc } from "firebase/firestore";

export default function ConfigMesas({ navigation }) {
  const [mesas, setMesas] = useState([]);
  const [nuevaMesa, setNuevaMesa] = useState("");
  const [editando, setEditando] = useState(null);
  const [valorEditado, setValorEditado] = useState("");

  // 🔄 Cargar mesas desde Firestore o local
  useEffect(() => {
    const cargar = async () => {
      try {
        const ref = doc(db, "CONFIG", "GENERAL");
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setMesas(data.mesas || []);
          await AsyncStorage.setItem("MESAS", JSON.stringify(data.mesas || []));
        } else {
          const local = await AsyncStorage.getItem("MESAS");
          if (local) setMesas(JSON.parse(local));
        }
      } catch (error) {
        console.error("⚠️ Error cargando mesas:", error);
      }
    };
    cargar();
  }, []);

  // 💾 Guardar mesas en Firestore y local
  const guardarMesas = async (nuevas) => {
    try {
      setMesas(nuevas);
      await AsyncStorage.setItem("MESAS", JSON.stringify(nuevas));

      const ref = doc(db, "CONFIG", "GENERAL");
      const snap = await getDoc(ref);
      const data = snap.exists() ? snap.data() : {};

      await setDoc(ref, { ...data, mesas: nuevas }, { merge: true });
    } catch (error) {
      Alert.alert("⚠️ Error", "No se pudieron guardar los cambios.");
    }
  };

  // ➕ Agregar mesa
  const agregarMesa = () => {
    if (!nuevaMesa.trim()) return;
    if (mesas.includes(nuevaMesa.trim())) {
      Alert.alert("⚠️ Mesa repetida", "Esa mesa ya existe.");
      return;
    }
    const nuevas = [...mesas, nuevaMesa.trim()];
    guardarMesas(nuevas);
    setNuevaMesa("");
  };

  // ✏️ Editar mesa
  const guardarEdicion = () => {
    if (!valorEditado.trim()) return;
    const nuevas = mesas.map((m, i) =>
      i === editando ? valorEditado.trim() : m
    );
    guardarMesas(nuevas);
    setEditando(null);
    setValorEditado("");
  };

  // ❌ Eliminar mesa
  const eliminarMesa = (mesa) => {
    Alert.alert("Eliminar mesa", `¿Eliminar la mesa ${mesa}?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => {
          const nuevas = mesas.filter((m) => m !== mesa);
          guardarMesas(nuevas);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>🪑 Configuración de Mesas</Text>

        {mesas.map((m, i) => (
          <View key={i} style={styles.row}>
            {editando === i ? (
              <>
                <TextInput
                  style={styles.inputEdit}
                  value={valorEditado}
                  onChangeText={setValorEditado}
                />
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: "#00ff88" }]}
                  onPress={guardarEdicion}
                >
                  <Text style={styles.btnText}>💾</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
                  onPress={() => {
                    setEditando(null);
                    setValorEditado("");
                  }}
                >
                  <Text style={styles.btnText}>✖</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.item}>{m}</Text>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: "#ffaa00" }]}
                  onPress={() => {
                    setEditando(i);
                    setValorEditado(m);
                  }}
                >
                  <Text style={styles.btnText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
                  onPress={() => eliminarMesa(m)}
                >
                  <Text style={styles.btnText}>🗑️</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ))}

        {/* Agregar nueva mesa */}
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            placeholder="Nueva mesa (ej: M5)"
            placeholderTextColor="#999"
            value={nuevaMesa}
            onChangeText={setNuevaMesa}
          />
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: "#4c5cff" }]}
            onPress={agregarMesa}
          >
            <Text style={styles.btnText}>➕</Text>
          </TouchableOpacity>
        </View>

        {/* Volver */}
        <TouchableOpacity
          style={[styles.backBtn]}
          onPress={() => navigation.navigate("ConfiguracionGeneral")}
        >
          <Text style={styles.backText}>⬅️ Volver</Text>
        </TouchableOpacity>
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
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1d33",
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  item: { color: "white", flex: 1, fontSize: 16, fontWeight: "bold" },
  input: {
    flex: 1,
    backgroundColor: "#10172a",
    color: "white",
    borderRadius: 8,
    padding: 10,
  },
  inputEdit: {
    flex: 1,
    backgroundColor: "#10172a",
    color: "#fff",
    borderRadius: 8,
    padding: 8,
  },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
  backBtn: {
    backgroundColor: "#4c5cff",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 20,
  },
  backText: { color: "white", fontWeight: "bold" },
});
