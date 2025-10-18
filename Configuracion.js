// ⚙️ Configuracion.js — PRO v2 (ID único + botón compacto + validaciones)
import { KeyboardAvoidingView, Platform } from "react-native";
import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import { doc, getDoc, setDoc } from "firebase/firestore";

const DEFAULT_CATEGORIES = ["Entradas", "Platos", "Bebidas", "Postres"];
const GENERAL_REF = doc(db, "CONFIG", "GENERAL");
const BACKUP_KEY = "CONFIG_BACKUP";

export default function Configuracion({ navigation }) {
  // Acceso / sesión
  const [usuario, setUsuario] = useState(null);
  // Datos
  const [mesas, setMesas] = useState([]);
  const [mozos, setMozos] = useState([]);
  const [menu, setMenu] = useState([]);
  const [categorias, setCategorias] = useState(DEFAULT_CATEGORIES);
  const [ultimoGuardado, setUltimoGuardado] = useState(null);

  // Formulario
  const [nuevoNombreMesa, setNuevoNombreMesa] = useState("");
  const [nuevoMozo, setNuevoMozo] = useState("");
  const [nuevoPlato, setNuevoPlato] = useState("");
  const [precioPlato, setPrecioPlato] = useState("");
  const [categoria, setCategoria] = useState(DEFAULT_CATEGORIES[0]);
  const [editandoPlatoId, setEditandoPlatoId] = useState(null);
  const [nuevaCategoria, setNuevaCategoria] = useState("");

  const [cargando, setCargando] = useState(true);
  const [guardandoTodo, setGuardandoTodo] = useState(false);

  // 🔒 Verificar rol
  useEffect(() => {
    const checkUser = async () => {
      try {
        const raw = await AsyncStorage.getItem("USUARIO_ACTUAL");
        if (!raw) {
          navigation.replace("LoginUsuarios");
          return;
        }
        const u = JSON.parse(raw);
        setUsuario(u);
        if (u.rol !== "admin") {
          Alert.alert("Acceso restringido", "Solo el administrador puede entrar aquí.");
          navigation.replace(u.rol === "cocina" ? "Cocina" : "SeleccionMesa");
        }
      } catch {
        navigation.replace("LoginUsuarios");
      }
    };
    checkUser();
  }, [navigation]);

  // 🔄 Cargar datos
  const cargarDatos = async () => {
    setCargando(true);
    try {
      const snap = await getDoc(GENERAL_REF);
      if (snap.exists()) {
        const data = snap.data();
        const mMesas = data.mesas || [];
        const mMozos = data.mozos || [];
        const mMenu = data.menu || [];
        const mCats = data.categorias?.length ? data.categorias : DEFAULT_CATEGORIES;

        setMesas(mMesas);
        setMozos(mMozos);
        setMenu(mMenu);
        setCategorias(mCats);
        setUltimoGuardado(data.updatedAt || null);

        await AsyncStorage.multiSet([
          ["MESAS", JSON.stringify(mMesas)],
          ["MOZOS", JSON.stringify(mMozos)],
          ["MENU", JSON.stringify(mMenu)],
          ["CATEGORIAS", JSON.stringify(mCats)],
        ]);
      }
    } catch (e) {
      console.log("⚠️ Error al cargar:", e);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // 💾 Guardar sección
  const guardarSeccion = async (key, data, setState) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
      setState(data);

      const payload = {
        mesas,
        mozos,
        menu,
        categorias,
        updatedAt: new Date().toISOString(),
      };

      if (key === "MESAS") payload.mesas = data;
      if (key === "MOZOS") payload.mozos = data;
      if (key === "MENU") payload.menu = data;
      if (key === "CATEGORIAS") payload.categorias = data;

      await setDoc(GENERAL_REF, payload);
      setUltimoGuardado(payload.updatedAt);
    } catch (e) {
      Alert.alert("⚠️", "No se pudo guardar la sección.");
    }
  };

  // ❌ Eliminar item
  const eliminarItem = (key, item, data, setState) => {
    const filtrado = data.filter((d) => d !== item && d.name !== item && d.id !== item);
    guardarSeccion(key, filtrado, setState);
  };

  // ➕ Guardar o editar plato
  const guardarPlato = async () => {
    if (!nuevoPlato.trim() || !precioPlato.trim()) {
      Alert.alert("Campos vacíos", "Completa el nombre y el precio.");
      return;
    }
    const precio = parseFloat(precioPlato);
    if (isNaN(precio) || precio <= 0) {
      Alert.alert("Precio inválido", "Debe ser un número mayor que 0.");
      return;
    }

    // Evitar duplicados
    const existe = menu.some(
      (p) =>
        p.name.toLowerCase() === nuevoPlato.trim().toLowerCase() &&
        p.id !== editandoPlatoId
    );
    if (existe) {
      Alert.alert("Duplicado", "Ese plato ya existe en el menú.");
      return;
    }

    if (editandoPlatoId) {
      const actualizado = menu.map((p) =>
        p.id === editandoPlatoId
          ? { ...p, name: nuevoPlato.trim(), price: precio, category: categoria }
          : p
      );
      await guardarSeccion("MENU", actualizado, setMenu);
      setEditandoPlatoId(null);
    } else {
      const nuevo = {
        id: "P" + Date.now().toString(), // 🔥 ID único
        name: nuevoPlato.trim(),
        price: precio,
        category: categoria,
      };
      await guardarSeccion("MENU", [...menu, nuevo], setMenu);
    }

    setNuevoPlato("");
    setPrecioPlato("");
  };

  // ✏️ Editar plato
  const editarPlato = (p) => {
    setEditandoPlatoId(p.id);
    setNuevoPlato(p.name);
    setPrecioPlato(p.price.toString());
    setCategoria(p.category);
  };

  const cancelarEdicion = () => {
    setEditandoPlatoId(null);
    setNuevoPlato("");
    setPrecioPlato("");
    setCategoria(categorias[0]);
  };

  // 🗂️ Categorías
  const agregarCategoria = async () => {
    const valor = nuevaCategoria.trim();
    if (!valor) return;
    if (categorias.includes(valor)) {
      Alert.alert("Ya existe", "Esa categoría ya está en la lista.");
      return;
    }
    const nuevas = [...categorias, valor];
    await guardarSeccion("CATEGORIAS", nuevas, setCategorias);
    setNuevaCategoria("");
  };

  const eliminarCategoria = async (cat) => {
    if (menu.some((p) => p.category === cat)) {
      Alert.alert("No permitido", "Hay platos con esa categoría.");
      return;
    }
    const nuevas = categorias.filter((c) => c !== cat);
    await guardarSeccion("CATEGORIAS", nuevas, setCategorias);
  };

  // 💾 Guardar todo
  const guardarTodo = async () => {
    if (guardandoTodo) return;
    setGuardandoTodo(true);
    try {
      const payload = {
        mesas,
        mozos,
        menu,
        categorias,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(GENERAL_REF, payload);
      await AsyncStorage.setItem(BACKUP_KEY, JSON.stringify(payload));
      setUltimoGuardado(payload.updatedAt);
      Alert.alert("✅ Todo guardado", "Configuración sincronizada.");
    } catch (e) {
      Alert.alert("⚠️ Error", "No se pudo guardar todo.");
    } finally {
      setGuardandoTodo(false);
    }
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={[styles.container, { justifyContent: "center" }]}>
          <ActivityIndicator size="large" color="#4c5cff" />
          <Text style={{ color: "white", marginTop: 10 }}>Cargando configuración…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.container}>
          <Text style={styles.title}>⚙️ Configuración</Text>

          {ultimoGuardado && (
            <Text style={styles.lastSaved}>
              🕒 Último guardado: {new Date(ultimoGuardado).toLocaleString()}
            </Text>
          )}

          {/* 🔄 Recargar / 💾 Guardar todo */}
          <View style={styles.rowButtons}>
            <TouchableOpacity
              style={[styles.btnInline, { backgroundColor: "#ffaa00" }]}
              onPress={cargarDatos}
            >
              <Text style={styles.btnText}>🔄 Recargar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.btnInline,
                { backgroundColor: guardandoTodo ? "#3a438b" : "#4c5cff" },
              ]}
              onPress={guardarTodo}
              disabled={guardandoTodo}
            >
              <Text style={styles.btnText}>
                {guardandoTodo ? "💾 Guardando..." : "💾 Guardar todo"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 👥 Usuarios */}
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: "#4c5cff" }]}
            onPress={() => navigation.navigate("Usuarios")}
          >
            <Text style={styles.btnText}>👥 Administrar usuarios</Text>
          </TouchableOpacity>

          {/* 🪑 Mesas */}
          <View style={styles.section}>
            <Text style={styles.subtitle}>🪑 Mesas</Text>
            {mesas.map((m) => (
              <View key={m} style={styles.row}>
                <Text style={styles.item}>{m}</Text>
                <TouchableOpacity
                  onPress={() => eliminarItem("MESAS", m, mesas, setMesas)}
                >
                  <Text style={styles.remove}>❌</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={styles.row}>
              <TextInput
                style={styles.input}
                placeholder="Nueva mesa (ej: M5)"
                placeholderTextColor="#888"
                value={nuevoNombreMesa}
                onChangeText={setNuevoNombreMesa}
              />
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => {
                  const val = nuevoNombreMesa.trim();
                  if (!val) return;
                  if (mesas.includes(val)) return Alert.alert("Ya existe");
                  guardarSeccion("MESAS", [...mesas, val], setMesas);
                  setNuevoNombreMesa("");
                }}
              >
                <Text style={styles.addText}>➕</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 👩‍🍳 Mozos */}
          <View style={styles.section}>
            <Text style={styles.subtitle}>👩‍🍳 Mozos</Text>
            {mozos.map((m) => (
              <View key={m} style={styles.row}>
                <Text style={styles.item}>{m}</Text>
                <TouchableOpacity
                  onPress={() => eliminarItem("MOZOS", m, mozos, setMozos)}
                >
                  <Text style={styles.remove}>❌</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={styles.row}>
              <TextInput
                style={styles.input}
                placeholder="Nuevo mozo"
                placeholderTextColor="#888"
                value={nuevoMozo}
                onChangeText={setNuevoMozo}
              />
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => {
                  const val = nuevoMozo.trim();
                  if (!val) return;
                  if (mozos.includes(val)) return Alert.alert("Ya existe");
                  guardarSeccion("MOZOS", [...mozos, val], setMozos);
                  setNuevoMozo("");
                }}
              >
                <Text style={styles.addText}>➕</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 🗂️ Categorías */}
          <View style={styles.section}>
            <Text style={styles.subtitle}>🗂️ Categorías</Text>
            <View style={styles.tagsWrap}>
              {categorias.map((cat, idx) => (
                <View key={`${cat}-${idx}`} style={styles.tag}>
                  <Text style={styles.tagText}>{cat}</Text>
                  <TouchableOpacity onPress={() => eliminarCategoria(cat)}>
                    <Text style={styles.tagRemove}>✖</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
            <View style={styles.row}>
              <TextInput
                style={styles.input}
                placeholder="Nueva categoría"
                placeholderTextColor="#888"
                value={nuevaCategoria}
                onChangeText={setNuevaCategoria}
              />
              <TouchableOpacity style={styles.addBtn} onPress={agregarCategoria}>
                <Text style={styles.addText}>➕</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 🍽️ Menú */}
          <View style={styles.section}>
            <Text style={styles.subtitle}>🍽️ Menú</Text>

            <View style={styles.rolesRow}>
              {categorias.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.rolBtn,
                    categoria === cat && styles.rolBtnActive,
                  ]}
                  onPress={() => setCategoria(cat)}
                >
                  <Text
                    style={[
                      styles.rolText,
                      categoria === cat && styles.rolTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Nombre del plato"
              placeholderTextColor="#888"
              value={nuevoPlato}
              onChangeText={setNuevoPlato}
            />
            <TextInput
              style={styles.input}
              placeholder="Precio"
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={precioPlato}
              onChangeText={setPrecioPlato}
            />

            <View style={styles.rowButtons}>
              {editandoPlatoId ? (
                <>
                  <TouchableOpacity
                    style={[styles.btnInline, { backgroundColor: "#00ff88" }]}
                    onPress={guardarPlato}
                  >
                    <Text style={styles.btnText}>💾 Actualizar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btnInline, { backgroundColor: "#666" }]}
                    onPress={cancelarEdicion}
                  >
                    <Text style={styles.btnText}>✖ Cancelar</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={[styles.btnInline, { backgroundColor: "#4c5cff" }]}
                  onPress={guardarPlato}
                >
                  <Text style={styles.btnText}>➕ Agregar plato</Text>
                </TouchableOpacity>
              )}
            </View>

            {categorias.map((cat, idxCat) => {
              const items = menu.filter((p) => p.category === cat);
              if (items.length === 0) return null;
              return (
              <View key={`${cat}-${idxCat}`} style={styles.categoryBlock}>
                  <Text style={styles.categoryTitle}>{cat}</Text>
                  {items.map((p, idx) => (
                    <View key={`${p.id}-${idx}`} style={styles.row}>
                      <Text style={styles.item}>
                        {p.name} — S/ {Number(p.price).toFixed(2)}
                      </Text>
                      <View style={{ flexDirection: "row", gap: 6 }}>
                        <TouchableOpacity
                          onPress={() => editarPlato(p)}
                          style={[styles.miniBtn, { backgroundColor: "#ffaa00" }]}
                        >
                          <Text style={styles.miniBtnText}>✏️</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => eliminarItem("MENU", p.id, menu, setMenu)}
                          style={[styles.miniBtn, { backgroundColor: "#ff4c4c" }]}
                        >
                          <Text style={styles.miniBtnText}>🗑️</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: { padding: 16 },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "white",
    marginBottom: 6,
    textAlign: "center",
  },
  lastSaved: {
    color: "#9cf",
    textAlign: "center",
    marginBottom: 12,
    fontSize: 12,
  },
  btn: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 14 },
  btnInline: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
    marginHorizontal: 4,
  },
  rowButtons: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  section: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  subtitle: { color: "#9cf", fontWeight: "bold", fontSize: 18, marginBottom: 8 },
  categoryBlock: { marginTop: 10, marginBottom: 8 },
  categoryTitle: {
    color: "#4c5cff",
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  item: { color: "white", flexShrink: 1, paddingRight: 10 },
  input: {
    flex: 1,
    backgroundColor: "#10172a",
    color: "white",
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  addBtn: {
    backgroundColor: "#4c5cff",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginLeft: 6,
  },
  addText: { color: "white", fontWeight: "bold" },
  remove: { color: "#ff6b6b", fontSize: 16 },
  rolesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  rolBtn: {
    backgroundColor: "#222",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  rolBtnActive: { backgroundColor: "#4c5cff" },
  rolText: { color: "#aaa", fontWeight: "bold", fontSize: 12 },
  rolTextActive: { color: "white" },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f1530",
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 8,
  },
  tagText: { color: "white", fontSize: 12, fontWeight: "600" },
  tagRemove: { color: "#ff6b6b", fontWeight: "bold" },
  miniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  miniBtnText: { color: "black", fontWeight: "bold" },
});
