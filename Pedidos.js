// 📄 Pedidos.js — versión con validación de stock previa al guardado
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState, useEffect, useMemo, useRef } from "react";
import {
  Alert,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { db } from "./firebaseConfig";
import {
  setDoc,
  doc,
  getDoc,
  updateDoc,
  serverTimestamp,
  collection,
  onSnapshot,
} from "firebase/firestore";
import uuid from "react-native-uuid";
import { obtenerMenuDelDia } from "./menuLogic";

function computeTotals(items) {
  return items.reduce((acc, i) => acc + i.price * i.qty, 0);
}
function formatMoney(n) {
  return "S/ " + n.toFixed(2);
}

// 🕒 Formatear hora
function formatHora(iso) {
  if (!iso) return "";
  const fecha = new Date(iso);
  return (
    fecha.toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }) +
    ` — ${fecha.getDate().toString().padStart(2, "0")}/${(fecha.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${fecha.getFullYear()}`
  );
}

// 👉 Orden fijo
const ORDEN_CATEGORIAS = [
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

// 👇 Determina la colección de Firestore según el día y el modo domingo
function getMenuCollectionName(modoDomingo = "") {
  const hoy = new Date();
  const dia = hoy.getDay();
  const hora = hoy.getHours();

  if (modoDomingo === "domingo_am") return "MENU_DOMINGO";
  if (modoDomingo === "domingo_pm") return "MENU";

  if (dia === 0) {
    const esManana = hora >= 6 && hora < 14;
    return esManana ? "MENU_DOMINGO" : "MENU";
  }
  return "MENU";
}

export default function Pedidos({ navigation, route }) {
  const { mesa, mozo } = route.params || {};
  const [cart, setCart] = useState([]);
  const [table, setTable] = useState(mesa || "T1");
  const [waiter, setWaiter] = useState(mozo || "");
  const [menu, setMenu] = useState([]);
  const [category, setCategory] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [modoDomingo, setModoDomingo] = useState("");
  const total = useMemo(() => computeTotals(cart), [cart]);
  const unsubRef = useRef(null);

  // 📦 Cargar mensaje
  const cargarMenu = useCallback(async (forzar = "") => {
    const { menu: menuAux, mensaje } = await obtenerMenuDelDia(forzar);
    setMensaje(mensaje);
    if (!category && Array.isArray(menuAux) && menuAux.length > 0) {
      const first = menuAux.find(
        (m) => (m.category || "").trim() !== "" && m.category !== "Platos"
      )?.category;
      if (first) setCategory(first);
    }
  }, [category]);

  // 🧲 Tiempo real
  const suscribirMenuTiempoReal = useCallback(() => {
    if (unsubRef.current) {
      try {
        unsubRef.current();
      } catch {}
      unsubRef.current = null;
    }

    const colName = getMenuCollectionName(modoDomingo);
    const ref = collection(db, colName);

    const unsub = onSnapshot(
      ref,
      (snap) => {
        let docs = snap.docs.map((d) => ({ id: d.id, ...d.data() })) || [];

        docs.sort((a, b) => {
          const ia = ORDEN_CATEGORIAS.indexOf(a.category);
          const ib = ORDEN_CATEGORIAS.indexOf(b.category);
          const ca = ia === -1 ? 999 : ia;
          const cb = ib === -1 ? 999 : ib;
          if (ca !== cb) return ca - cb;
          return (a.name || "").localeCompare(b.name || "", "es");
        });

        setMenu(docs);

        if (!category) {
          const first = docs.find(
            (m) => (m.category || "").trim() !== "" && m.category !== "Platos"
          )?.category;
          if (first) setCategory(first);
        }
      },
      (err) => console.error("Error onSnapshot menú:", err)
    );

    unsubRef.current = unsub;
  }, [modoDomingo, category]);

  useFocusEffect(
    useCallback(() => {
      cargarMenu(modoDomingo);
      suscribirMenuTiempoReal();
      return () => {
        if (unsubRef.current) {
          try {
            unsubRef.current();
          } catch {}
          unsubRef.current = null;
        }
      };
    }, [cargarMenu, suscribirMenuTiempoReal, modoDomingo])
  );

  // 🔹 Cargar mozo
  useEffect(() => {
    const cargarMozo = async () => {
      const user = await AsyncStorage.getItem("USUARIO_ACTUAL");
      if (user) {
        const datos = JSON.parse(user);
        setWaiter(datos.nombre || "");
      }
    };
    cargarMozo();
  }, []);

  // ➕ Agregar producto
  const addToCart = async (item) => {
    try {
      const colName = getMenuCollectionName(modoDomingo);
      const ref = doc(db, colName, item.id);
      const snap = await getDoc(ref);
      let stockActual = 0;

      if (snap.exists()) {
        const data = snap.data();
        stockActual = data.stock || 0;
        if (stockActual <= 0) {
          Alert.alert("⚠️ Sin stock", `${item.name} está agotado.`);
          return;
        }
      }

      setCart((prev) => {
        const existing = prev.find((p) => p.id === item.id);
        const nuevaCantidad = existing ? existing.qty + 1 : 1;
        if (nuevaCantidad > stockActual) {
          Alert.alert(
            "⚠️ Stock insuficiente",
            `Solo hay ${stockActual} unidades disponibles de ${item.name}.`
          );
          return prev;
        }
        if (existing) {
          return prev.map((p) =>
            p.id === item.id ? { ...p, qty: nuevaCantidad } : p
          );
        }
        return [...prev, { ...item, qty: 1, uniqueId: uuid.v4() }];
      });
    } catch (e) {
      console.error("Error verificando stock:", e);
    }
  };

  // ➖ Quitar producto
  const decFromCart = (uniqueId) => {
    setCart((prev) =>
      prev
        .map((p) => (p.uniqueId === uniqueId ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );
  };

  // 💾 Guardar pedido
  const sendOrder = async () => {
    if (guardando) return;
    if (cart.length === 0) {
      Alert.alert("⚠️ Carrito vacío", "Agrega al menos un producto.");
      return;
    }

    // 🧩 Verificación previa de stock antes de guardar
    for (const p of cart) {
      if (["Broaster", "Mostribroster", "Salchibroster"].includes(p.category)) {
        const lower = p.name.toLowerCase();
        let pieza = "";
        if (lower.includes("alita")) pieza = "alita";
        else if (lower.includes("pierna")) pieza = "pierna";
        else if (lower.includes("encuentro")) pieza = "encuentro";
        else if (lower.includes("pecho")) pieza = "pecho";

        if (pieza) {
          const refPieza = doc(db, "STOCK_PIEZAS", pieza);
          const snapPieza = await getDoc(refPieza);
          if (snapPieza.exists()) {
            const data = snapPieza.data();
            const stockActual = data.stock || 0;
            if (stockActual < p.qty) {
              Alert.alert(
                "⚠️ Stock insuficiente",
                `Solo quedan ${stockActual} ${pieza}(s) disponibles.`
              );
              return;
            }
          }
        }
      } else {
        const colName = getMenuCollectionName(modoDomingo);
        const ref = doc(db, colName, p.id);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          const stockActual = data.stock || 0;
          if (stockActual < p.qty) {
            Alert.alert(
              "⚠️ Sin stock suficiente",
              `${p.name} tiene solo ${stockActual} unidades disponibles.`
            );
            return;
          }
        }
      }
    }

    setGuardando(true);
    try {
      const totalRecalc = computeTotals(cart);
      const correlativoRef = doc(db, "SETTINGS", "correlativo");
      const snap = await getDoc(correlativoRef);
      let correlativoActual = snap.exists() ? snap.data().numero || 1 : 1;
      const numPedido = `PED-${String(correlativoActual).padStart(4, "0")}`;
      const mesaFinal = table && table.trim() !== "" ? table : "DELIVERY";
      const horaActual = new Date().toISOString();

      const newOrder = {
        numeroPedido: numPedido,
        table: mesaFinal,
        waiter,
        cart,
        total: totalRecalc,
        status: "pendiente",
        updatedAt: horaActual,
      };

      await setDoc(doc(db, "ORDERS", numPedido), newOrder);
      await updateDoc(correlativoRef, {
        numero: correlativoActual + 1,
        updatedAt: serverTimestamp(),
      });

      const colName = getMenuCollectionName(modoDomingo);

      for (const p of cart) {
        try {
          if (["Broaster", "Mostribroster", "Salchibroster"].includes(p.category)) {
            const lower = p.name.toLowerCase();
            let pieza = "";
            if (lower.includes("alita")) pieza = "alita";
            else if (lower.includes("pierna")) pieza = "pierna";
            else if (lower.includes("encuentro")) pieza = "encuentro";
            else if (lower.includes("pecho")) pieza = "pecho";

            if (pieza) {
              const refPieza = doc(db, "STOCK_PIEZAS", pieza);
              const snapPieza = await getDoc(refPieza);
              if (snapPieza.exists()) {
                const data = snapPieza.data();
                const nuevoStock = Math.max((data.stock || 0) - p.qty, 0);
                await updateDoc(refPieza, { stock: nuevoStock });

                if (nuevoStock <= 2) {
                  Alert.alert(
                    "⚠️ Stock bajo",
                    `${pieza.toUpperCase()} está con solo ${nuevoStock} unidades.`
                  );
                }
              }
            }
          } else {
            const ref = doc(db, colName, p.id);
            const snap = await getDoc(ref);
            if (snap.exists()) {
              const data = snap.data();
              const nuevoStock = Math.max((data.stock || 0) - p.qty, 0);
              await updateDoc(ref, { stock: nuevoStock });
            }
          }
        } catch (err) {
          console.error(`Error actualizando stock de ${p.name}:`, err);
        }
      }

      Alert.alert("✅ Pedido guardado", `Se guardó el ${numPedido}`);
      setCart([]);
      navigation.navigate("VerPedidos");
    } catch (error) {
      console.error("Error guardando pedido:", error);
      Alert.alert("⚠️ Error", "No se pudo guardar el pedido.");
    } finally {
      setGuardando(false);
    }
  };

  const filteredMenu = useMemo(() => {
    const lista = category ? menu.filter((m) => m.category === category) : menu;
    return lista.filter((m) => {
      if (["Broaster", "Mostribroster", "Salchibroster"].includes(m.category)) {
        return true;
      }
      return (m.stock ?? 1) > 0;
    });
  }, [menu, category]);

  const hoy = new Date();
  const esDomingo = hoy.getDay() === 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "#0b1020" }}
    >
      <View style={{ flex: 1 }}>
        {/* 🟣 Encabezado */}
        <View style={styles.header}>
          <Text style={styles.mensajePrincipal}>{mensaje}</Text>
          <Text style={styles.subtext}>
            🪑 Mesa {table} | 👨‍🍳 {waiter}
          </Text>
          <Text style={styles.horaText}>🕒 {formatHora(new Date())}</Text>

          {esDomingo && (
            <TouchableOpacity
              style={styles.toggleBtn}
              onPress={() => {
                const nuevoModo =
                  modoDomingo === "domingo_am" ? "domingo_pm" : "domingo_am";
                setModoDomingo(nuevoModo);
                cargarMenu(nuevoModo);
              }}
            >
              <Text style={styles.toggleText}>
                {modoDomingo === "domingo_am"
                  ? "🌙 Ver Menú Noche"
                  : "☀️ Ver Menú Mañana"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 🟢 Categorías */}
        <View style={styles.categoriasContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriasScroll}
          >
            {ORDEN_CATEGORIAS.filter((cat) =>
              menu.some((m) => m.category === cat)
            ).map((cat, index) => (
              <TouchableOpacity
                key={`${cat}-${index}`}
                onPress={() => setCategory(cat)}
                style={[
                  styles.categoriaBtn,
                  category === cat && styles.categoriaBtnActiva,
                ]}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.categoriaText,
                    category === cat && styles.categoriaTextActiva,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 🧾 Lista */}
        <FlatList
          data={filteredMenu}
          keyExtractor={(i) => i.id.toString()}
          contentContainerStyle={{ padding: 10, paddingBottom: 160 }}
          nestedScrollEnabled={true}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => addToCart(item)}>
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={styles.cardPrice}>{formatMoney(item.price)}</Text>
            </Pressable>
          )}
        />

        {/* 🧺 Carrito */}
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
        </View>

        {/* 🟣 Footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.verPedidosBtn}
            onPress={() => navigation.navigate("VerPedidos")}
          >
            <Text style={styles.verPedidosText}>📋 Ver pedidos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sendBtn, guardando && { opacity: 0.6 }]}
            onPress={sendOrder}
          >
            <Text style={styles.sendText}>
              {guardando ? "Guardando..." : "Guardar pedido"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// 🎨 Estilos
const styles = StyleSheet.create({
  header: {
    backgroundColor: "#1b2445",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#141a33",
  },
  mensajePrincipal: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtext: {
    color: "#9bb2ff",
    fontSize: 14,
    marginTop: 3,
    textAlign: "center",
  },
  horaText: {
    color: "#bbb",
    fontSize: 13,
    fontStyle: "italic",
    marginTop: 2,
  },
  toggleBtn: {
    marginTop: 6,
    backgroundColor: "#4c5cff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  toggleText: { color: "white", fontWeight: "bold" },
  categoriasContainer: {
    backgroundColor: "#0b1020",
    paddingVertical: 8,
    borderBottomColor: "#1c264b",
    borderBottomWidth: 1,
  },
  categoriasScroll: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  categoriaBtn: {
    backgroundColor: "#1e2238",
    borderRadius: 14,
    height: 48,
    minWidth: 120,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 5,
    paddingHorizontal: 20,
  },
  categoriaBtnActiva: { backgroundColor: "#4c5cff", transform: [{ scale: 1.04 }] },
  categoriaText: { color: "#ccc", fontWeight: "bold", fontSize: 16 },
  categoriaTextActiva: { color: "white", fontSize: 17 },
  card: {
    backgroundColor: "#10172a",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  cardName: { color: "white", fontWeight: "700", fontSize: 16 },
  cardPrice: { color: "#c9d4ff", marginTop: 5, fontSize: 15 },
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
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ff4c4c",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  remove: { color: "white", fontWeight: "800", fontSize: 22 },
  totalText: { color: "white", fontWeight: "800", marginTop: 6 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1b2445",
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#2a3360",
    paddingBottom: Platform.OS === "android" ? 45 : 20,
  },
  verPedidosBtn: {
    flex: 1,
    backgroundColor: "#2f3a68",
    borderRadius: 10,
    paddingVertical: 12,
    marginRight: 6,
    alignItems: "center",
  },
  verPedidosText: { color: "white", fontWeight: "700", fontSize: 15 },
  sendBtn: {
    flex: 1,
    backgroundColor: "#4c5cff",
    borderRadius: 10,
    paddingVertical: 12,
    marginLeft: 6,
    alignItems: "center",
  },
  sendText: { color: "white", fontWeight: "800", fontSize: 15 },
});
