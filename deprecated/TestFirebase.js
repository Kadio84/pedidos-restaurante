import React, { useEffect } from "react";
import { View, Text } from "react-native";
import { db } from "./firebaseConfig";
import { setDoc, doc, getDoc } from "firebase/firestore";

export default function TestFirebase() {
  useEffect(() => {
    console.log("🚀 Ejecutando TestFirebase..."); // 👈 Confirmar si entra
    const probarFirebase = async () => {
      try {
        console.log("🚀 Probando conexión con Firestore...");

        const ref = doc(db, "TEST", "conexion");
        await setDoc(ref, { mensaje: "Hola desde Expo", fecha: new Date().toISOString() });

        const snap = await getDoc(ref);
        if (snap.exists()) {
          console.log("✅ Conexión OK — Firestore respondió:", snap.data());
        } else {
          console.log("⚠️ Documento no encontrado después de escribirlo");
        }
      } catch (err) {
        console.error("❌ Error al conectar con Firestore:", err);
      }
    };

    probarFirebase();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0b1020" }}>
      <Text style={{ color: "white", fontSize: 18 }}>🔍 Probando conexión con Firestore...</Text>
    </View>
  );
}
