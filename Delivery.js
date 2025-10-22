// 📦 Delivery.js — validación, pagos, stock por piezas y onSnapshot en tiempo real (versión con verificación previa)
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  TextInput,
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
  query,
  orderBy,
  runTransaction,
  increment,
} from "firebase/firestore";
import uuid from "react-native-uuid";
import { obtenerMenuDelDia } from "./menuLogic"; // seguimos usando para mostrar el mensaje

// -----------------------------
// Utilidades
// -----------------------------
function computeTotals(items) {
  return items.reduce((acc, i) => acc + i.price * i.qty, 0);
}
function formatMoney(n) {
  return "S/ " + Number(n || 0).toFixed(2);
}
const SOLO_LETRAS_REGEX = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]*$/;
const SOLO_TELEFONO_REGEX = /^[0-9+\s-]{7,15}$/;

const CATEGORIAS_POR_PIEZAS = ["Broaster", "Mostribroster", "Salchibroster"];

// Mapea el ítem a la pieza a descontar (si aplica)
function piezaDeItem(item) {
  const name = (item?.name || "").toLowerCase();
  if (name.includes("alita")) return "alita";
  if (name.includes("pierna")) return "pierna";
  if (name.includes("encuentro")) return "encuentro";
  if (name.includes("pecho")) return "pecho";
  return null; // ítem que no consume pieza específica
}

// Determina la colección que toca escuchar en tiempo real (no bloquea lunes)
function getMenuCollectionName() {
  const hoy = new Date();
  const dia = hoy.getDay(); // 0=Domingo
  const hora = hoy.getHours();

  if (dia === 0) {
    // Domingo: AM -> MENU_DOMINGO, PM -> MENU
    const esManana = hora >= 6 && hora < 14;
    return esManana ? "MENU_DOMINGO" : "MENU";
    }
  // Martes–Sábado y Lunes: MENU (acordamos abrir todos los días)
  return "MENU";
}

// -----------------------------
// Componente principal
// -----------------------------
export default function Delivery({ navigation }) {
  const [cart, setCart] = useState([]);
  const [waiter, setWaiter] = useState("");
  const [menu, setMenu] = useState([]);
  const [category, setCategory] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [pago, setPago] = useState("Efectivo"); // default
  const [observacion, setObservacion] = useState("");
  const total = useMemo(() => computeTotals(cart), [cart]);

  const unsubscribeRef = useRef(null);

  // -----------------------------
  // Cargar mensaje del día (y setear categoría inicial)
  // -----------------------------
  const cargarMensajeYPrimeraCategoria = useCallback(async () => {
    try {
      const { menu: menuIni, mensaje } = await obtenerMenuDelDia();
      setMensaje(mensaje);
      // el menú final lo daremos por onSnapshot; si quieres pre-cargar, puedes setear aquí
      if (menuIni?.length > 0 && !category) {
        const firstCat = menuIni.find(
          (m) => (m.category || "").trim() !== "" && m.category !== "Platos"
        )?.category;
        if (firstCat) setCategory(firstCat);
      }
    } catch (e) {
      console.error("Error cargando mensaje inicial:", e);
    }
  }, [category]);

  // -----------------------------
  // Suscripción en tiempo real a la colección de menú
  // -----------------------------
  const suscribirMenuTiempoReal = useCallback(() => {
    try {
      // Limpia suscripción anterior si existía
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }

      const colName = getMenuCollectionName();
      const ref = collection(db, colName);

      // ✅ Ordenamos por category (y luego ordenamos por nuestro orden fijo)
      const qRef = query(ref, orderBy("category"));

      const unsub = onSnapshot(
        qRef,
        (snap) => {
          const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

          // 🔹 Ordenar categorías en el mismo orden que ConfigMenu
          const ordenFijo = [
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

          docs.sort((a, b) => {
            const iA = ordenFijo.indexOf(a.category);
            const iB = ordenFijo.indexOf(b.category);
            return (iA === -1 ? 999 : iA) - (iB === -1 ? 999 : iB);
          });

          setMenu(docs || []);

          // Si no hay categoría seleccionada, setear una válida
          if (!category) {
            const firstCat = docs.find(
              (m) => (m.category || "").trim() !== "" && m.category !== "Platos"
            )?.category;
            if (firstCat) setCategory(firstCat);
          }
        },
        (err) => {
          console.error("Error onSnapshot menú:", err);
        }
      );

      unsubscribeRef.current = unsub;
    } catch (err) {
      console.error("Error suscribiendo menú en tiempo real:", err);
    }
  }, [category]);

  useEffect(() => {
    cargarMensajeYPrimeraCategoria();
    suscribirMenuTiempoReal();
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [cargarMensajeYPrimeraCategoria, suscribirMenuTiempoReal]);

  // -----------------------------
  // Cargar mozo actual
  // -----------------------------
  useEffect(() => {
    const cargarMozo = async () => {
      const user = await AsyncStorage.getItem("USUARIO_ACTUAL");
      if (user) {
        const datos = JSON.parse(user);
        setWaiter(datos?.nombre || "");
      }
    };
    cargarMozo();
  }, []);

  // -----------------------------
  // Validación inmediata del nombre
  // -----------------------------
  const handleNombreChange = (text) => {
    if (!SOLO_LETRAS_REGEX.test(text)) {
      Alert.alert("⚠️ Solo letras", "El nombre no puede contener números ni símbolos.");
      return;
    }
    setCliente(text);
  };

  // -----------------------------
  // Agregar producto (con control de stock actual)
  // -----------------------------
  const addToCart = async (item) => {
    try {
      // Verifica el stock real en Firestore para evitar agregar más de lo disponible
      const colName = getMenuCollectionName();
      const ref = doc(db, colName, item.id);
      const snap = await getDoc(ref);
      let stockActual = 0;

      if (snap.exists()) {
        const data = snap.data();
        stockActual = data.stock || 0;

        if (stockActual <= 0 && !CATEGORIAS_POR_PIEZAS.includes(item.category)) {
          Alert.alert("⚠️ Sin stock", `${item.name} está agotado.`);
          return;
        }
      }

      // Si consume pieza, verificar stock de la pieza específica
      const pieza = CATEGORIAS_POR_PIEZAS.includes(item.category) ? piezaDeItem(item) : null;
      if (pieza) {
        const refPieza = doc(db, "STOCK_PIEZAS", pieza);
        const snapPieza = await getDoc(refPieza);
        const stockPieza = snapPieza.exists() ? snapPieza.data().stock || 0 : 0;

        if (stockPieza <= 0) {
          Alert.alert("⚠️ Sin stock", `No hay ${pieza} disponible para ${item.name}.`);
          return;
        }
      }

      setCart((prev) => {
        const existing = prev.find((p) => p.id === item.id);
        const nuevaCantidad = existing ? existing.qty + 1 : 1;

        // Límite por stock del producto (si controlas por ítem)
        if (stockActual > 0 && nuevaCantidad > stockActual) {
          Alert.alert(
            "⚠️ Stock insuficiente",
            `Solo hay ${stockActual} unidades disponibles de ${item.name}.`
          );
          return prev;
        }

        // Límite por stock de pieza
        if (pieza) {
          // en addToCart ya verificamos que había al menos 1; para múltiplos, validamos cantidad contra pieza
          // (si quieres la verificación exacta del acumulado, se hace mejor en la validación previa al guardado)
        }

        if (existing) {
          return prev.map((p) => (p.id === item.id ? { ...p, qty: nuevaCantidad } : p));
        }
        return [...prev, { ...item, qty: 1, uniqueId: uuid.v4() }];
      });
    } catch (e) {
      console.error("Error verificando stock:", e);
    }
  };

  // -----------------------------
  // Quitar producto del carrito
  // -----------------------------
  const decFromCart = (uniqueId) => {
    setCart((prev) =>
      prev
        .map((p) => (p.uniqueId === uniqueId ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );
  };

  // -----------------------------
  // Guardar pedido con validación estricta y descuentos atómicos
  // -----------------------------
  const sendOrder = async () => {
    if (guardando) return;

    // Validaciones básicas
    if (!cliente.trim()) {
      Alert.alert("⚠️ Nombre requerido", "Ingrese el nombre del cliente.");
      return;
    }
    if (!SOLO_LETRAS_REGEX.test(cliente)) {
      Alert.alert("⚠️ Nombre inválido", "El nombre solo debe contener letras y espacios.");
      return;
    }
    if (!telefono.trim() || !SOLO_TELEFONO_REGEX.test(telefono.trim())) {
      Alert.alert("⚠️ Teléfono inválido", "Ingrese un teléfono válido (7–15 dígitos).");
      return;
    }
    if (!pago.trim()) {
      Alert.alert("⚠️ Falta forma de pago", "Seleccione Efectivo, Yape o Plin.");
      return;
    }
    if (cart.length === 0) {
      Alert.alert("⚠️ Carrito vacío", "Agrega al menos un producto.");
      return;
    }

    // 🔎 VALIDACIÓN DE STOCK PREVIA (producto y piezas) — NO SE CREA NADA SI FALTA STOCK
    for (const p of cart) {
      const colName = getMenuCollectionName();
      const ref = doc(db, colName, p.id);
      const snap = await getDoc(ref);

      if (!snap.exists()) {
        Alert.alert("⚠️ Error", `${p.name} no existe en el menú.`);
        return;
      }

      const data = snap.data();
      const stockActual = data.stock || 0;
      if (stockActual < p.qty) {
        Alert.alert("⚠️ Stock insuficiente", `${p.name} solo tiene ${stockActual} en stock.`);
        return;
      }

      // Si pertenece a una categoría por piezas, verificar pieza específica
      if (CATEGORIAS_POR_PIEZAS.includes(p.category)) {
        const pieza = piezaDeItem(p);
        if (pieza) {
          const refPieza = doc(db, "STOCK_PIEZAS", pieza);
          const snapPieza = await getDoc(refPieza);
          const stockPieza = snapPieza.exists() ? snapPieza.data().stock || 0 : 0;

          if (stockPieza < p.qty) {
            Alert.alert(
              "⚠️ Stock insuficiente",
              `Solo hay ${stockPieza} ${pieza}${stockPieza === 1 ? "" : "s"} disponibles para ${p.name}.`
            );
            return;
          }
        }
      }
    }

    setGuardando(true);
    try {
      const colName = getMenuCollectionName();
      const correlativoRef = doc(db, "SETTINGS", "correlativo");

      // 1) Obtener correlativo y crear pedido en transacción para evitar duplicados
      const { numeroPedido } = await runTransaction(db, async (tx) => {
        const snapCorrel = await tx.get(correlativoRef);
        const correl = snapCorrel.exists() ? snapCorrel.data().numero || 1 : 1;
        const numPedido = `PED-${String(correl).padStart(4, "0")}`;

        const totalRecalc = computeTotals(cart);
        const orderDocRef = doc(db, "ORDERS", numPedido);

        const payload = {
          numeroPedido: numPedido,
          table: "DELIVERY",
          waiter,
          cliente: cliente.trim(),
          telefono: telefono.trim(),
          pago,
          observacion,
          cart,
          total: totalRecalc,
          status: "pendiente",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        tx.set(orderDocRef, payload);
        tx.set(
          correlativoRef,
          { numero: correl + 1, updatedAt: serverTimestamp() },
          { merge: true }
        );

        return { numeroPedido: numPedido };
      });

      // 2) Descontar stocks de productos y de piezas con incrementos atómicos
      for (const p of cart) {
        const itemRef = doc(db, colName, p.id);
        try {
          await updateDoc(itemRef, { stock: increment(-p.qty) });
        } catch (e) {
          console.warn(`No se pudo actualizar stock de ${p.name}:`, e?.message || e);
        }

        // Si consume pieza, descuéntala de su documento correspondiente
        if (CATEGORIAS_POR_PIEZAS.includes(p.category)) {
          const pieza = piezaDeItem(p);
          if (pieza) {
            const refPieza = doc(db, "STOCK_PIEZAS", pieza);
            try {
              await updateDoc(refPieza, { stock: increment(-p.qty) });

              // Obtener el nuevo stock para alertar si está bajo (opcional: lect-otra)
              const s = await getDoc(refPieza);
              const resto = s.exists() ? s.data().stock || 0 : 0;
              if (resto <= 2) {
                Alert.alert("⚠️ Stock bajo", `${pieza.toUpperCase()} queda con ${resto}.`);
              }
            } catch (e) {
              console.warn(`No se pudo actualizar STOCK_PIEZAS (${pieza}):`, e?.message || e);
            }
          }
        }
      }

      Alert.alert("✅ Pedido guardado", `Delivery ${numeroPedido} registrado.`);
      // Limpia el formulario
      setCart([]);
      setCliente("");
      setTelefono("");
      setPago("Efectivo");
      setObservacion("");
      // Si quieres, te llevo a VerPedidos:
      // navigation.navigate("VerPedidos");
    } catch (error) {
      console.error("Error guardando pedido:", error);
      Alert.alert("⚠️ Error", "No se pudo guardar el pedido.");
    } finally {
      setGuardando(false);
    }
  };

  // -----------------------------
  // Mostrar siempre broaster, mostribroster y salchibroster aunque stock sea 0
  // -----------------------------
  const filteredMenu = useMemo(() => {
    const base = Array.isArray(menu) ? menu : [];
    const visibles = base.filter((m) => {
      if (CATEGORIAS_POR_PIEZAS.includes(m.category)) return true;
      return (m?.stock ?? 0) > 0;
    });
    if (!category) return visibles;
    return visibles.filter((m) => m.category === category);
  }, [menu, category]);

  // -----------------------------
  // Render
  // -----------------------------
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "#0b1020" }}
    >
      <FlatList
        data={filteredMenu}
        keyExtractor={(i) => (i?.id ? String(i.id) : Math.random().toString(36))}
        ListHeaderComponent={
          <>
            {/* 🟣 Encabezado */}
            <View style={styles.header}>
              <Text style={styles.mensajePrincipal}>{mensaje}</Text>
              <Text style={styles.subtext}>🛵 Pedido Delivery | 👨‍🍳 {waiter}</Text>
            </View>

            {/* 🧍 Datos del cliente */}
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Nombre del cliente"
                placeholderTextColor="#999"
                value={cliente}
                onChangeText={handleNombreChange}
                returnKeyType="next"
              />

              <TextInput
                style={styles.input}
                placeholder="Teléfono"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
                value={telefono}
                onChangeText={setTelefono}
                returnKeyType="next"
              />

              {/* 🔘 Forma de pago */}
              <Text style={styles.label}>💳 Forma de pago</Text>
              <View style={styles.pagoContainer}>
                {["Efectivo", "Yape", "Plin"].map((metodo) => (
                  <TouchableOpacity
                    key={metodo}
                    style={[styles.pagoBtn, pago === metodo && styles.pagoBtnActivo]}
                    onPress={() => setPago(metodo)}
                    activeOpacity={0.9}
                  >
                    <Text style={[styles.pagoText, pago === metodo && styles.pagoTextActivo]}>
                      {metodo === "Efectivo"
                        ? "💵 Efectivo"
                        : metodo === "Yape"
                        ? "📱 Yape"
                        : "💳 Plin"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={[styles.input, { height: 60 }]}
                placeholder="Observación (opcional)"
                placeholderTextColor="#999"
                multiline
                value={observacion}
                onChangeText={setObservacion}
              />
            </View>

            {/* 🟢 Categorías */}
            <View style={styles.categoriasContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriasScroll}
              >
                {[...new Set((menu || []).map((m) => m.category))]
                  .filter((cat) => cat && cat.trim() !== "" && cat !== "Platos")
                  .map((cat, index) => (
                    <TouchableOpacity
                      key={`${cat}-${index}`}
                      onPress={() => setCategory(cat)}
                      style={[styles.categoriaBtn, category === cat && styles.categoriaBtnActiva]}
                      activeOpacity={0.9}
                    >
                      <Text
                        style={[styles.categoriaText, category === cat && styles.categoriaTextActiva]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </ScrollView>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 10, marginLeft: 10 }]}>
              🍽️ Menú disponible
            </Text>
          </>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => addToCart(item)}>
            <Text style={styles.cardName}>{item.name}</Text>
            <Text style={styles.cardPrice}>{formatMoney(item.price)}</Text>
          </Pressable>
        )}
        ListFooterComponent={
          <>
            {/* 🧺 Carrito */}
            <View style={styles.cart}>
              <Text style={styles.sectionTitle}>🧾 Carrito</Text>
              {cart.map((p) => (
                <View key={p.uniqueId} style={styles.cartRow}>
                  <Text style={styles.cartItem}>
                    {p.qty}x {p.name}
                  </Text>
                  <Pressable style={styles.removeBtn} onPress={() => decFromCart(p.uniqueId)}>
                    <Text style={styles.remove}>−</Text>
                  </Pressable>
                </View>
              ))}
              <Text style={styles.totalText}>Total: {formatMoney(total)}</Text>
            </View>

            {/* 🟣 Botón Guardar */}
            <TouchableOpacity
              style={[styles.sendBtn, guardando && { opacity: 0.6 }]}
              onPress={sendOrder}
              disabled={guardando}
            >
              <Text style={styles.sendText}>
                {guardando ? "Guardando..." : "💾 Guardar Pedido Delivery"}
              </Text>
            </TouchableOpacity>
          </>
        }
        contentContainerStyle={{ paddingBottom: 150 }}
      />
    </KeyboardAvoidingView>
  );
}

// -----------------------------
// Estilos
// -----------------------------
const styles = StyleSheet.create({
  header: {
    backgroundColor: "#1b2445",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#141a33",
  },
  mensajePrincipal: { color: "#fff", fontSize: 18, fontWeight: "bold", textAlign: "center" },
  subtext: { color: "#9bb2ff", fontSize: 14, marginTop: 3, textAlign: "center" },

  form: {
    backgroundColor: "#10172a",
    margin: 10,
    borderRadius: 8,
    padding: 10,
  },
  input: {
    backgroundColor: "#0b1020",
    color: "white",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginVertical: 5,
    fontSize: 15,
  },

  label: {
    color: "#9bb2ff",
    marginTop: 8,
    marginBottom: 4,
    fontWeight: "700",
  },
  pagoContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  pagoBtn: {
    flex: 1,
    backgroundColor: "#1e2238",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  pagoBtnActivo: {
    backgroundColor: "#4c5cff",
    transform: [{ scale: 1.03 }],
  },
  pagoText: { color: "#ccc", fontWeight: "700" },
  pagoTextActivo: { color: "white" },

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
    marginHorizontal: 10,
  },
  cardName: { color: "white", fontWeight: "700", fontSize: 16 },
  cardPrice: { color: "#c9d4ff", marginTop: 5, fontSize: 15 },

  cart: {
    backgroundColor: "#0b1020",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#1a2347",
  },
  sectionTitle: { color: "white", fontWeight: "800", marginBottom: 8, marginHorizontal: 10 },
  cartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 6,
    marginHorizontal: 10,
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

  totalText: { color: "white", fontWeight: "800", marginTop: 6, marginHorizontal: 10 },

  sendBtn: {
    marginHorizontal: 10,
    marginTop: 10,
    backgroundColor: "#4c5cff",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  sendText: { color: "white", fontWeight: "800", fontSize: 16 },
});
