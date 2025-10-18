// 📄 ConfigMozos.js — administración de mozos con edición y sincronización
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

export default function ConfigMozos({ navigation }) {
  const [mozos, setMozos] = useState([]);
  const [nuevoMozo, setNuevoMozo] = useState("");
  const [editando, setEditando] = useState(null);
  const [valorEditado, setValorEditado] = useState("");

  // 🔄 Cargar mozos desde Firestore o local
  useEffect(() => {
    const cargar = async () => {
      try {
        const ref = doc(db, "CONFIG", "GENERAL");
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setMozos(data.mozos || []);
          await AsyncStorage.setItem("MOZOS", JSON.stringify(data.mozos || []));
        } else {
          const local = await AsyncStorage.getItem("MOZOS");
          if (local) setMozos(JSON.parse(local));
        }
      } catch (error) {
        console.error("⚠️ Error cargando mozos:", error);
      }
    };
    cargar();
  }, []);

  // 💾 Guardar cambios
  const guardarMozos = async (nuevos) => {
    try {
      setMozos(nuevos);
      await AsyncStorage.setItem("MOZOS", JSON.stringify(nuevos));

      const ref = doc(db, "CONFIG", "GENERAL");
      const snap = await getDoc(ref);
      const data = snap.exists() ? snap.data() : {};

      await setDoc(ref, { ...data, mozos: nuevos }, { merge: true });
    } catch (error) {
      Alert.alert("⚠️ Error", "No se pudieron guardar los cambios.");
    }
  };

  // ➕ Agregar mozo
  const agregarMozo = () => {
    if (!nuevoMozo.trim()) return;
    if (mozos.includes(nuevoMozo.trim())) {
      Alert.alert("⚠️ Mozo repetido", "Ese mozo ya existe.");
      return;
    }
    const nuevos = [...mozos, nuevoMozo.trim()];
    guardarMozos(nuevos);
    setNuevoMozo("");
  };

  // ✏️ Guardar edición
  const guardarEdicion = () => {
    if (!valorEditado.trim()) return;
    const nuevos = mozos.map((m, i) =>
      i === editando ? valorEditado.trim() : m
    );
    guardarMozos(nuevos);
    setEditando(null);
    setValorEditado("");
  };

  // ❌ Eliminar mozo
  const eliminarMozo = (mozo) => {
    Alert.alert("Eliminar mozo", `¿Eliminar a ${mozo}?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => {
          const nuevos = mozos.filter((m) => m !== mozo);
          guardarMozos(nuevos);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>👨‍🍳 Configuración de Mozos</Text>

        {mozos.map((m, i) => (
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
                  onPress={() => eliminarMozo(m)}
                >
                  <Text style={styles.btnText}>🗑️</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ))}

        {/* Agregar nuevo mozo */}
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            placeholder="Nuevo mozo (ej: Carlos)"
            placeholderTextColor="#999"
            value={nuevoMozo}
            onChangeText={setNuevoMozo}
          />
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: "#4c5cff" }]}
            onPress={agregarMozo}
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
