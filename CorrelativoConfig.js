// ⚙️ CorrelativoConfig.js — sincronizado con Firestore
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { db } from "./firebaseConfig";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

export default function CorrelativoConfig() {
  const [current, setCurrent] = useState(1);
  const [newNumber, setNewNumber] = useState("");
  const docRef = doc(db, "SETTINGS", "correlativo");

  // 🔄 Cargar correlativo global de Firestore
  useFocusEffect(
    useCallback(() => {
      const loadCorrelativo = async () => {
        try {
          const snapshot = await getDoc(docRef);
          if (snapshot.exists()) {
            const data = snapshot.data();
            setCurrent(data.numero || 1);
            await AsyncStorage.setItem(
              "NEXT_ORDER_NUMBER",
              data.numero.toString()
            );
            console.log("📦 Correlativo Firestore:", data.numero);
          } else {
            // si no existe el documento, lo creamos
            await setDoc(docRef, { numero: 1, updatedAt: serverTimestamp() });
            setCurrent(1);
          }
        } catch (error) {
          console.error("Error cargando correlativo:", error);
        }
      };
      loadCorrelativo();
    }, [])
  );

  // 💾 Guardar nuevo correlativo (Firestore + local)
  const guardarNuevo = async () => {
    if (!newNumber.trim() || isNaN(newNumber)) {
      Alert.alert("⚠️ Error", "Ingresa un número válido");
      return;
    }

    try {
      const num = parseInt(newNumber);
      await updateDoc(docRef, { numero: num, updatedAt: serverTimestamp() });
      await AsyncStorage.setItem("NEXT_ORDER_NUMBER", num.toString());
      setCurrent(num);
      setNewNumber("");
      Alert.alert("✅ Guardado", "Correlativo actualizado en la nube.");
    } catch (error) {
      console.error("Error guardando correlativo:", error);
      Alert.alert("⚠️ Error", "No se pudo actualizar el correlativo.");
    }
  };

  // ♻️ Resetear correlativo
  const resetCorrelativo = async () => {
    Alert.alert("Reiniciar correlativo", "¿Seguro que deseas reiniciar a PED-0001?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Reiniciar",
        onPress: async () => {
          try {
            await setDoc(docRef, { numero: 1, updatedAt: serverTimestamp() });
            await AsyncStorage.setItem("NEXT_ORDER_NUMBER", "1");
            setCurrent(1);
            Alert.alert("✅ Reiniciado", "El correlativo se reinició en Firestore.");
          } catch (error) {
            console.error("Error reiniciando:", error);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>⚙️ Configurar Correlativo</Text>

        <View style={styles.infoBox}>
          <Text style={styles.label}>Número actual:</Text>
          <Text style={styles.current}>PED-{String(current).padStart(4, "0")}</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Nuevo número (ej: 25)"
          placeholderTextColor="#999"
          keyboardType="numeric"
          value={newNumber}
          onChangeText={setNewNumber}
        />

        <TouchableOpacity style={styles.saveBtn} onPress={guardarNuevo}>
          <Text style={styles.btnText}>💾 Guardar nuevo correlativo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.resetBtn} onPress={resetCorrelativo}>
          <Text style={styles.btnText}>♻️ Reiniciar a PED-0001</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d22" },
  container: {
    flex: 1,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
  },
  infoBox: {
    backgroundColor: "#1a1d33",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: "center",
  },
  label: { color: "#9cf", fontSize: 16 },
  current: { color: "white", fontSize: 28, fontWeight: "bold", marginTop: 5 },
  input: {
    backgroundColor: "#10172a",
    color: "white",
    borderRadius: 8,
    padding: 10,
    width: "80%",
    textAlign: "center",
    marginBottom: 12,
  },
  saveBtn: {
    backgroundColor: "#4c5cff",
    padding: 12,
    borderRadius: 10,
    width: "80%",
    alignItems: "center",
    marginBottom: 10,
  },
  resetBtn: {
    backgroundColor: "#ff4c4c",
    padding: 12,
    borderRadius: 10,
    width: "80%",
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "bold" },
});
