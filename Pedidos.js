import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState, useEffect } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "./firebaseConfig";
import { setDoc, doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import uuid from "react-native-uuid"; // 🆔 Generador de IDs únicos

const CATEGORIES = ["Entradas", "Platos", "Bebidas", "Postres"];

function computeTotals(items) {
  return items.reduce((acc, i) => acc + i.price * i.qty, 0);
}
function formatMoney(n) {
  return "S/ " + n.toFixed(2);
}

export default function Pedidos({ navigation, route }) {
  const { mesa, mozo, pedidoExistente } = route.params || {};
  const [category, setCategory] = useState("Entradas");
  const [cart, setCart] = useState([]);
  const [table, setTable] = useState(mesa || "T1");
  const [waiter, setWaiter] = useState(mozo || "Ana");
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [guardando, setGuardando] = useState(false); // 🚫 Previene duplicados

  const total = useMemo(() => computeTotals(cart), [cart]);

  useEffect(() => {
    if (pedidoExistente) {
      setTable(pedidoExistente.table);
      setWaiter(pedidoExistente.waiter);
      setCart(pedidoExistente.cart);
    }
  }, [pedidoExistente]);

  // 🍽️ Cargar menú desde AsyncStorage
  useFocusEffect(
    useCallback(() => {
      const cargarMenu = async () => {
        try {
          const data = await AsyncStorage.getItem("MENU");
          if (data) {
            setMenu(JSON.parse(data));
          } else {
            setMenu([]);
          }
        } catch (error) {
          console.log("Error al cargar menú:", error);
        }
      };
      cargarMenu();
    }, [])
  );

  // 📦 Cargar pedidos guardados
  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem("ORDERS");
      if (saved) setOrders(JSON.parse(saved));
    })();
  }, []);

  // ➕ Agregar producto al carrito (ID único garantizado)
  const addToCart = (item) => {
    const baseId = `${item.id}-${item.category}-${item.name}`;
    const uniqueId = `${baseId}-${uuid.v4()}`; // 🔑 ID completamente único

    setCart((prev) => {
      const existing = prev.find(
        (p) => p.id === item.id && p.category === item.category
      );
      if (existing) {
        return prev.map((p) =>
          p.id === item.id && p.category === item.category
            ? { ...p, qty: p.qty + 1 }
            : p
        );
      }
      return [...prev, { ...item, qty: 1, uniqueId }];
    });
  };

  // ➖ Quitar producto del carrito
  const decFromCart = (uniqueId) => {
    setCart((prev) =>
      prev
        .map((p) => (p.uniqueId === uniqueId ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );
  };

  // 💾 Guardar pedido (local + Firestore + correlativo global)
  const sendOrder = async () => {
    if (guardando) return; // 🚫 evita doble toque móvil
    setGuardando(true);

    if (cart.length === 0) {
      Alert.alert("⚠️ Carrito vacío", "Agrega al menos un producto.");
      setGuardando(false);
      return;
    }

    try {
      const totalRecalc = computeTotals(cart);
      const saved = await AsyncStorage.getItem("ORDERS");
      const orders = saved ? JSON.parse(saved) : [];

      // 🔹 Leer correlativo global desde Firestore
      const correlativoRef = doc(db, "SETTINGS", "correlativo");
      const snap = await getDoc(correlativoRef);
      let correlativoActual = 1;

      if (snap.exists()) {
        correlativoActual = snap.data().numero || 1;
      } else {
        await setDoc(correlativoRef, { numero: 1, updatedAt: serverTimestamp() });
      }

      const numPedido = `PED-${String(correlativoActual).padStart(4, "0")}`;

      // 🔹 Crear pedido
      const newOrder = {
        numeroPedido: numPedido,
        table,
        waiter,
        cart,
        total: totalRecalc,
        status: "pendiente",
        updatedAt: new Date().toISOString(),
      };

      // 🔹 Actualizar correlativo global (+1)
      await updateDoc(correlativoRef, {
        numero: correlativoActual + 1,
        updatedAt: serverTimestamp(),
      });

      // 🔹 Guardar localmente
      const updatedOrders = [...orders, newOrder];
      await AsyncStorage.setItem("ORDERS", JSON.stringify(updatedOrders));

      // 🔥 Guardar en Firestore
      await setDoc(doc(db, "ORDERS", numPedido), newOrder);

      Alert.alert("✅ Pedido guardado", `Se guardó el ${numPedido}`, [
        { text: "OK", onPress: () => navigation.navigate("VerPedidos") },
      ]);

      setCart([]);
    } catch (error) {
      console.error("Error guardando pedido:", error);
      Alert.alert("⚠️ Error", "No se pudo guardar el pedido.");
    } finally {
      setGuardando(false);
    }
  };

  const filteredMenu = useMemo(
    () => menu.filter((m) => m.category === category),
    [menu, category]
  );

  if (menu.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          ⚠️ No hay platos configurados.{"\n"}Ve a ⚙️ Configuración.
        </Text>
        <TouchableOpacity
          style={[styles.sendBtn, { marginTop: 20 }]}
          onPress={() => navigation.navigate("Configuracion")}
        >
          <Text style={styles.sendText}>Ir a configuración</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "#0b1020" }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.subheader}>
            🪑 Mesa {table} | 👩‍🍳 Mozo {waiter}
          </Text>
        </View>

        {/* 🔹 Menú de categorías sin scroll */}
        <View style={styles.categoryBar}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={styles.categoryBtn}
            >
              <Text
                style={[
                  styles.categoryText,
                  c === category && styles.categoryTextActive,
                ]}
              >
                {c}
              </Text>
            </Pressable>
          ))}
        </View>

        <FlatList
          data={filteredMenu}
          keyExtractor={(i, index) => `${i.id}-${i.category}-${i.name}-${index}`}
          contentContainerStyle={{ padding: 10 }}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => addToCart(item)}
            >
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={styles.cardPrice}>{formatMoney(item.price)}</Text>
            </Pressable>
          )}
        />

        <View style={styles.cart}>
          <Text style={styles.sectionTitle}>🧾 Carrito</Text>
          {cart.map((p) => (
            <View key={p.uniqueId} style={styles.cartRow}>
              <Text style={styles.cartItem}>
                {p.qty}x {p.name}
              </Text>
              <Pressable
                style={styles.removeBtn}
                onPress={() => decFromCart(p.uniqueId)}
              >
                <Text style={styles.remove}>−</Text>
              </Pressable>
            </View>
          ))}
          <Text style={styles.totalText}>Total: {formatMoney(total)}</Text>

          <Pressable
            style={[styles.sendBtn, guardando && { opacity: 0.6 }]}
            onPress={sendOrder}
            disabled={guardando}
          >
            <Text style={styles.sendText}>
              {guardando ? "Guardando..." : "Guardar pedido"}
            </Text>
          </Pressable>

          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: "#2b2e50", marginTop: 6 }]}
            onPress={() => navigation.navigate("VerPedidos")}
          >
            <Text style={styles.sendText}>📋 Ver pedidos guardados</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  header: {
    backgroundColor: "#1b2445",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#141a33",
  },
  subheader: {
    color: "#bcd9ff",
    fontSize: 18,
    fontWeight: "700",
    marginTop: -30,
    textAlign: "center",
  },
  categoryBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#0b1020",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1a2347",
  },
  categoryBtn: { paddingHorizontal: 10 },
  categoryText: { color: "#aaa", fontWeight: "bold", fontSize: 15 },
  categoryTextActive: { color: "#4c5cff" },
  card: {
    backgroundColor: "#10172a",
    borderRadius: 10,
    padding: 10,
    marginVertical: 6,
    justifyContent: "center",
    alignSelf: "stretch",
  },
  cardName: { color: "white", fontWeight: "700" },
  cardPrice: { color: "#c9d4ff", marginTop: 5 },
  cart: {
    backgroundColor: "#0b1020",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#1a2347",
  },
  sectionTitle: { color: "white", fontWeight: "800", marginBottom: 8 },
  cartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 6,
  },
  cartItem: { color: "white", flex: 1 },
  removeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#ff4c4c",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  remove: { color: "white", fontWeight: "800", fontSize: 24 },
  totalText: { color: "white", fontWeight: "800", marginTop: 10 },
  sendBtn: {
    backgroundColor: "#4c5cff",
    marginTop: 10,
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
  },
  sendText: { color: "white", fontWeight: "800" },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0b1020",
    padding: 20,
  },
  emptyText: { color: "white", textAlign: "center", fontSize: 16 },
});
