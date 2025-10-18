// 📄 ConfigMenu.js — gestión completa del menú con categorías y edición
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { db } from "./firebaseConfig";
import { doc, getDoc, setDoc } from "firebase/firestore";

export default function ConfigMenu({ navigation }) {
  const [menu, setMenu] = useState([]);
  const [nuevoPlato, setNuevoPlato] = useState("");
  const [precioPlato, setPrecioPlato] = useState("");
  const [categoria, setCategoria] = useState("Platos");
  const [editando, setEditando] = useState(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [precioEditado, setPrecioEditado] = useState("");
  const [categoriaEditada, setCategoriaEditada] = useState("Platos");

  const CATEGORIES = ["Entradas", "Platos", "Bebidas", "Postres"];

  // 🔄 Cargar menú desde Firestore o local
  useEffect(() => {
    const cargar = async () => {
      try {
        const ref = doc(db, "CONFIG", "GENERAL");
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setMenu(data.menu || []);
          await AsyncStorage.setItem("MENU", JSON.stringify(data.menu || []));
        } else {
          const local = await AsyncStorage.getItem("MENU");
          if (local) setMenu(JSON.parse(local));
        }
      } catch (error) {
        console.error("⚠️ Error cargando menú:", error);
      }
    };
    cargar();
  }, []);

  // 💾 Guardar en Firestore y local
  const guardarMenu = async (nuevoMenu) => {
    try {
      setMenu(nuevoMenu);
      await AsyncStorage.setItem("MENU", JSON.stringify(nuevoMenu));

      const ref = doc(db, "CONFIG", "GENERAL");
      const snap = await getDoc(ref);
      const data = snap.exists() ? snap.data() : {};
      await setDoc(ref, { ...data, menu: nuevoMenu }, { merge: true });
    } catch (error) {
      Alert.alert("⚠️ Error", "No se pudieron guardar los cambios.");
    }
  };

  // ➕ Agregar nuevo plato
  const agregarPlato = () => {
    if (!nuevoPlato.trim() || !precioPlato.trim()) {
      Alert.alert("⚠️ Incompleto", "Completa nombre y precio del plato.");
      return;
    }

    const nuevo = {
      id: "P" + (menu.length + 1),
      name: nuevoPlato.trim(),
      price: parseFloat(precioPlato),
      category: categoria,
    };

    const nuevoMenu = [...menu, nuevo];
    guardarMenu(nuevoMenu);
    setNuevoPlato("");
    setPrecioPlato("");
  };

  // ✏️ Guardar edición
  const guardarEdicion = () => {
    if (!nombreEditado.trim() || !precioEditado.trim()) return;

    const actualizado = menu.map((p, i) =>
      i === editando
        ? {
            ...p,
            name: nombreEditado.trim(),
            price: parseFloat(precioEditado),
            category: categoriaEditada,
          }
        : p
    );

    guardarMenu(actualizado);
    setEditando(null);
    setNombreEditado("");
    setPrecioEditado("");
  };

  // ❌ Eliminar plato
  const eliminarPlato = (plato) => {
    Alert.alert("Eliminar plato", `¿Eliminar "${plato.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => {
          const nuevoMenu = menu.filter((p) => p.id !== plato.id);
          guardarMenu(nuevoMenu);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>🍽️ Configuración del Menú</Text>

        {CATEGORIES.map((cat) => (
          <View key={cat} style={styles.categoryBlock}>
            <Text style={styles.categoryTitle}>{cat}</Text>

            {menu
              .filter((p) => p.category === cat)
              .map((p, i) => (
                <View key={p.id} style={styles.row}>
                  {editando === i ? (
                    <>
                      <TextInput
                        style={styles.inputEdit}
                        value={nombreEditado}
                        onChangeText={setNombreEditado}
                      />
                      <TextInput
                        style={[styles.inputEdit, { width: 70 }]}
                        keyboardType="numeric"
                        value={precioEditado.toString()}
                        onChangeText={setPrecioEditado}
                      />
                      <TouchableOpacity
                        style={[styles.btn, { backgroundColor: "#00ff88" }]}
                        onPress={guardarEdicion}
                      >
                        <Text style={styles.btnText}>💾</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
                        onPress={() => setEditando(null)}
                      >
                        <Text style={styles.btnText}>✖</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <Text style={styles.item}>
                        {p.name} — S/ {p.price.toFixed(2)}
                      </Text>
                      <TouchableOpacity
                        style={[styles.btn, { backgroundColor: "#ffaa00" }]}
                        onPress={() => {
                          setEditando(i);
                          setNombreEditado(p.name);
                          setPrecioEditado(p.price.toString());
                          setCategoriaEditada(p.category);
                        }}
                      >
                        <Text style={styles.btnText}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.btn, { backgroundColor: "#ff4c4c" }]}
                        onPress={() => eliminarPlato(p)}
                      >
                        <Text style={styles.btnText}>🗑️</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              ))}
          </View>
        ))}

        {/* ➕ Nuevo plato */}
        <View style={styles.section}>
          <Text style={styles.subtitle}>➕ Agregar nuevo plato</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre del plato"
            placeholderTextColor="#888"
            value={nuevoPlato}
            onChangeText={setNuevoPlato}
          />
          <TextInput
            style={styles.input}
            placeholder="Precio (ej: 15.50)"
            placeholderTextColor="#888"
            keyboardType="numeric"
            value={precioPlato}
            onChangeText={setPrecioPlato}
          />

          <View style={styles.rolesRow}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.rolBtn,
                  categoria === c && styles.rolBtnActive,
                ]}
                onPress={() => setCategoria(c)}
              >
                <Text
                  style={[
                    styles.rolText,
                    categoria === c && styles.rolTextActive,
                  ]}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.btnAdd]}
            onPress={agregarPlato}
          >
            <Text style={styles.btnAddText}>Guardar plato</Text>
          </TouchableOpacity>
        </View>

        {/* 🔙 Volver */}
        <TouchableOpacity
          style={styles.backBtn}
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
    fontWeight: "bold",
    fontSize: 20,
    marginBottom: 10,
    textAlign: "center",
  },
  section: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  subtitle: { color: "#9cf", fontWeight: "bold", marginBottom: 8 },
  categoryBlock: { marginBottom: 10 },
  categoryTitle: {
    color: "#4c5cff",
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1d33",
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
  },
  item: { color: "white", flex: 1, fontSize: 15 },
  input: {
    backgroundColor: "#10172a",
    color: "white",
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  inputEdit: {
    backgroundColor: "#10172a",
    color: "#fff",
    borderRadius: 8,
    padding: 6,
    flex: 1,
  },
  rolesRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 8,
  },
  rolBtn: {
    backgroundColor: "#222",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  rolBtnActive: { backgroundColor: "#4c5cff" },
  rolText: { color: "#aaa", fontWeight: "bold" },
  rolTextActive: { color: "#fff" },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  btnText: { color: "white", fontSize: 16, fontWeight: "bold" },
  btnAdd: {
    backgroundColor: "#00bfff",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
    marginTop: 8,
  },
  btnAddText: { color: "#fff", fontWeight: "bold" },
  backBtn: {
    backgroundColor: "#4c5cff",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 20,
  },
  backText: { color: "white", fontWeight: "bold" },
});
