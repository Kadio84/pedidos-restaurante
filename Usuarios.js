// 📄 Usuarios.js — administración completa de usuarios (Firestore)
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";

export default function Usuarios({ navigation }) {
  const [usuarios, setUsuarios] = useState([]);
  const [nombre, setNombre] = useState("");
  const [rol, setRol] = useState("mozo");
  const [clave, setClave] = useState("");
  const [editando, setEditando] = useState(null);

  // 🔄 Cargar lista de usuarios
  const cargarUsuarios = async () => {
    try {
      const snapshot = await getDocs(collection(db, "USUARIOS"));
      const lista = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setUsuarios(lista);
    } catch (error) {
      console.error("Error cargando usuarios:", error);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  // 💾 Guardar o actualizar usuario
  const guardarUsuario = async () => {
    if (!nombre.trim() || !clave.trim()) {
      Alert.alert("⚠️ Campos vacíos", "Completa todos los campos.");
      return;
    }

    try {
      if (editando) {
        const ref = doc(db, "USUARIOS", editando);
        await updateDoc(ref, { nombre, rol, clave });
        Alert.alert("✅ Actualizado", "Usuario actualizado correctamente.");
        setEditando(null);
      } else {
        await addDoc(collection(db, "USUARIOS"), {
          nombre,
          rol,
          clave,
          activo: true,
        });
        Alert.alert("✅ Agregado", "Nuevo usuario registrado.");
      }

      setNombre("");
      setClave("");
      setRol("mozo");
      cargarUsuarios();
    } catch (error) {
      console.error("Error guardando usuario:", error);
      Alert.alert("⚠️ Error", "No se pudo guardar el usuario.");
    }
  };

  // 🟢 Activar/Desactivar usuario
  const toggleActivo = async (usuario) => {
    try {
      const ref = doc(db, "USUARIOS", usuario.id);
      await updateDoc(ref, { activo: !usuario.activo });
      cargarUsuarios();
    } catch (error) {
      console.error("Error al cambiar estado:", error);
    }
  };

  // ✏️ Editar usuario
  const editarUsuario = (u) => {
    setEditando(u.id);
    setNombre(u.nombre);
    setRol(u.rol);
    setClave(u.clave);
  };

  // 🗑️ Eliminar usuario
  const eliminarUsuario = async (id) => {
    Alert.alert("Eliminar usuario", "¿Deseas eliminar este usuario?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "USUARIOS", id));
            cargarUsuarios();
          } catch (error) {
            console.error("Error eliminando usuario:", error);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>👥 Administración de Usuarios</Text>

        {/* 📋 Formulario */}
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Nombre del usuario"
            placeholderTextColor="#999"
            value={nombre}
            onChangeText={setNombre}
          />

          <TextInput
            style={styles.input}
            placeholder="Clave"
            placeholderTextColor="#999"
            value={clave}
            onChangeText={setClave}
          />

          {/* Rol */}
          <View style={styles.rolesRow}>
            {["mozo", "cocina", "admin"].map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.rolBtn, rol === r && styles.rolBtnActive]}
                onPress={() => setRol(r)}
              >
                <Text
                  style={[
                    styles.rolText,
                    rol === r && styles.rolTextActive,
                  ]}
                >
                  {r.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={guardarUsuario}>
            <Text style={styles.saveText}>
              {editando ? "💾 Actualizar" : "➕ Agregar"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 📄 Lista de usuarios */}
        {usuarios.map((u) => (
          <View key={u.id} style={styles.card}>
            <Text style={styles.userText}>
              👤 {u.nombre} ({u.rol.toUpperCase()})
            </Text>
            <Text style={styles.passText}>🔑 {u.clave}</Text>
            <Text style={styles.status}>
              {u.activo ? "🟢 Activo" : "🔴 Inactivo"}
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: "#ffaa00" }]}
                onPress={() => editarUsuario(u)}
              >
                <Text style={styles.btnText}>✏️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btn,
                  { backgroundColor: u.activo ? "#ff4c4c" : "#00ff88" },
                ]}
                onPress={() => toggleActivo(u)}
              >
                <Text style={styles.btnText}>
                  {u.activo ? "⛔" : "✅"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: "#555" }]}
                onPress={() => eliminarUsuario(u.id)}
              >
                <Text style={styles.btnText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* 🔙 Volver */}
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: "#4c5cff", marginTop: 20 }]}
          onPress={() => navigation.goBack()}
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
  container: { padding: 16 },
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  form: {
    backgroundColor: "#1a1d33",
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#10172a",
    color: "white",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  rolesRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 8,
  },
  rolBtn: {
    backgroundColor: "#222",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  rolBtnActive: { backgroundColor: "#4c5cff" },
  rolText: { color: "#aaa", fontWeight: "bold" },
  rolTextActive: { color: "white" },
  saveBtn: {
    backgroundColor: "#00bfff",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  saveText: { color: "white", fontWeight: "bold" },
  card: {
    backgroundColor: "#1a1d33",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  userText: { color: "white", fontWeight: "bold" },
  passText: { color: "#9cf", fontSize: 13 },
  status: { color: "#ffd700", marginTop: 4 },
  actions: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 8,
  },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
