// 📄 ConfigMenu.js — versión estable con categorías flexibles y scroll horizontal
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
import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import uuid from "react-native-uuid";

export default function ConfigMenu({ navigation }) {
  const [menu, setMenu] = useState([]);
  const [nuevoPlato, setNuevoPlato] = useState("");
  const [precioPlato, setPrecioPlato] = useState("");
  const [categoria, setCategoria] = useState("Broaster");
  const [editando, setEditando] = useState(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [precioEditado, setPrecioEditado] = useState("");
  const [categoriaEditada, setCategoriaEditada] = useState("Broaster");

  const CATEGORIES = [
    "Broaster",
    "Mostribroster",
    "Salchibroster",
    "Salchipapa",
    "Hamburguesas",
    "Chaufa y adicionales",
    "Adicionales",
    "Bebidas",
    "Bebidas calientes",
  ];

  // 🔄 Cargar menú desde Firestore
  const cargarMenu = async () => {
    try {
      const snapshot = await getDocs(collection(db, "MENU"));
      const items = snapshot.docs.map((d) => d.data());
      setMenu(items);
      await AsyncStorage.setItem("MENU", JSON.stringify(items));
    } catch (error) {
      console.error("⚠️ Error cargando menú:", error);
    }
  };

  useEffect(() => {
    cargarMenu();
  }, []);

  // 💾 Agregar nuevo plato
  const agregarPlato = async () => {
    if (!nuevoPlato.trim() || !precioPlato.trim()) {
      Alert.alert("⚠️ Incompleto", "Completa nombre y precio del plato.");
      return;
    }

    const nuevo = {
      id: uuid.v4(),
      name: nuevoPlato.trim(),
      price: parseFloat(precioPlato),
      category: categoria,
      stock: 0,
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, "MENU", nuevo.id), nuevo);
      const nuevoMenu = [...menu, nuevo];
      setMenu(nuevoMenu);
      await AsyncStorage.setItem("MENU", JSON.stringify(nuevoMenu));
      setNuevoPlato("");
      setPrecioPlato("");
    } catch (error) {
      Alert.alert("⚠️ Error", "No se pudo guardar el plato.");
    }
  };

  // ✏️ Guardar edición
  const guardarEdicion = async () => {
    if (!nombreEditado.trim() || !precioEditado.trim()) return;

    try {
      const plato = menu[editando];
      const actualizado = {
        ...plato,
        name: nombreEditado.trim(),
        price: parseFloat(precioEditado),
        category: categoriaEditada,
        updatedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, "MENU", actualizado.id), actualizado);

      const nuevoMenu = [...menu];
      nuevoMenu[editando] = actualizado;
      setMenu(nuevoMenu);
      await AsyncStorage.setItem("MENU", JSON.stringify(nuevoMenu));
      setEditando(null);
    } catch (error) {
      console.error("Error al editar plato:", error);
    }
  };

  // ❌ Eliminar plato
  const eliminarPlato = (plato) => {
    Alert.alert("Eliminar plato", `¿Eliminar "${plato.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "MENU", plato.id));
            const nuevoMenu = menu.filter((p) => p.id !== plato.id);
            setMenu(nuevoMenu);
            await AsyncStorage.setItem("MENU", JSON.stringify(nuevoMenu));
          } catch (error) {
            Alert.alert("⚠️ Error", "No se pudo eliminar el plato.");
          }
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
              // 🧩 Comparación flexible (ignora mayúsculas/minúsculas)
              .filter(
                (p) =>
                  p.category &&
                  p.category.toLowerCase() === cat.toLowerCase()
              )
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

          {/* 🔹 Scroll horizontal para categorías */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rolesRow}
          >
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.rolBtn, categoria === c && styles.rolBtnActive]}
                onPress={() => setCategoria(c)}
              >
                <Text
                  style={[styles.rolText, categoria === c && styles.rolTextActive]}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.btnAdd} onPress={agregarPlato}>
            <Text style={styles.btnAddText}>Guardar plato</Text>
          </TouchableOpacity>
        </View>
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
    alignItems: "center",
    paddingVertical: 6,
  },
  rolBtn: {
    backgroundColor: "#222",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginHorizontal: 5,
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
});
