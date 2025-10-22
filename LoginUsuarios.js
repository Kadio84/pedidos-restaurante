// 📄 LoginUsuarios.js — Inicio de sesión con clave + roles + limpieza automática de sesión
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import { collection, getDocs, setDoc, doc } from "firebase/firestore";

export default function LoginUsuarios({ navigation }) {
  const [clave, setClave] = useState("");
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🚫 Siempre limpiar sesión anterior al abrir la app
  useEffect(() => {
    const limpiarSesion = async () => {
      await AsyncStorage.removeItem("USUARIO_ACTUAL");
      console.log("🧹 Sesión anterior eliminada, se pedirá login nuevamente.");
    };
    limpiarSesion();
  }, []);

  // 🔄 Cargar usuarios al iniciar
  useEffect(() => {
    const cargarUsuarios = async () => {
      try {
        const snap = await getDocs(collection(db, "USUARIOS"));
        const data = snap.docs.map((d) => d.data());
        setUsuarios(data);
        setLoading(false);

        // Si no hay usuarios, creamos el admin inicial automáticamente
        if (data.length === 0) {
          await crearPrimerAdmin();
        }
      } catch (error) {
        console.log("⚠️ Error al cargar usuarios:", error);
        setLoading(false);
      }
    };
    cargarUsuarios();
  }, []);

  // 🧑‍💻 Crear primer usuario administrador
  const crearPrimerAdmin = async () => {
    try {
      const adminUser = {
        nombre: "Administrador",
        clave: "9999",
        rol: "admin",
        creadoEn: new Date().toISOString(),
      };
      await setDoc(doc(db, "USUARIOS", "admin"), adminUser);
      setUsuarios([adminUser]);
      Alert.alert(
        "🆕 Sistema inicializado",
        "Se creó el primer usuario admin (clave: 9999)."
      );
      console.log("✅ Primer usuario creado:", adminUser);
    } catch (error) {
      console.error("❌ Error creando admin inicial:", error);
    }
  };

  // 🔐 Iniciar sesión
  const iniciarSesion = async () => {
    if (!clave.trim()) {
      Alert.alert("⚠️ Ingresa tu clave de acceso");
      return;
    }

    const user = usuarios.find((u) => u.clave === clave.trim());

    if (!user) {
      Alert.alert("❌ Clave incorrecta", "Verifica e intenta nuevamente.");
      setClave(""); // 🧹 Limpia el campo de clave automáticamente
      return;
    }

    await AsyncStorage.setItem("USUARIO_ACTUAL", JSON.stringify(user));
    navegarPorRol(user.rol);
  };

  // 🧭 Navegación según rol
  const navegarPorRol = (rol) => {
    switch (rol) {
      case "admin":
        navigation.replace("SeleccionMesa");
        break;
      case "mozo":
        navigation.replace("SeleccionMesa");
        break;
      case "cocina":
        navigation.replace("Cocina");
        break;
      default:
        Alert.alert("⚠️ Rol no reconocido", "Contacta con el administrador.");
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <Text style={styles.loading}>Cargando usuarios...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>🍽️ Sistema de Pedidos</Text>
        <Text style={styles.subtitle}>Inicia sesión con tu clave</Text>

        <TextInput
          style={styles.input}
          placeholder="🔑 Ingresa tu clave"
          placeholderTextColor="#888"
          secureTextEntry
          value={clave}
          onChangeText={setClave}
          returnKeyType="done"
          onSubmitEditing={iniciarSesion}
        />

        <TouchableOpacity style={styles.btn} onPress={iniciarSesion}>
          <Text style={styles.btnText}>Ingresar</Text>
        </TouchableOpacity>

        <Text style={styles.info}>
          {usuarios.length > 0
            ? "Usa tu clave para ingresar."
            : "Creando usuario admin por primera vez..."}
        </Text>
      </View>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  title: {
    color: "white",
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 10,
  },
  subtitle: { color: "#9cf", fontSize: 16, marginBottom: 20 },
  input: {
    backgroundColor: "#1a1d33",
    color: "white",
    padding: 12,
    borderRadius: 10,
    width: "80%",
    fontSize: 16,
    textAlign: "center",
  },
  btn: {
    backgroundColor: "#4c5cff",
    padding: 12,
    borderRadius: 10,
    width: "80%",
    alignItems: "center",
    marginTop: 15,
  },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
  info: { color: "#888", fontSize: 13, marginTop: 20 },
  loading: { color: "white", fontSize: 16 },
});
