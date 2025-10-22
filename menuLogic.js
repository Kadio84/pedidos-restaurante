// 📄 menuLogic.js — versión estable (sin índices, sin cierre de lunes, orden fijo)
import { collection, getDocs } from "firebase/firestore";
import { db } from "./firebaseConfig";

/**
 * Obtiene el menú según el día y hora actual.
 * Domingo: usa MENU_DOMINGO (mañana) o MENU (tarde/noche).
 * Lunes a sábado: usa MENU normal.
 */
export async function obtenerMenuDelDia(forzar = "") {
  const hoy = new Date();
  const dia = hoy.getDay(); // 0 = Domingo
  const hora = hoy.getHours();

  let coleccion = "MENU";
  let mensaje = "";

  // 🟦 Domingo (manual o automático)
  if (dia === 0 || forzar.startsWith("domingo")) {
    const esManana = hora >= 6 && hora < 14;
    const usarMenuDomingo = forzar === "domingo_am" || (forzar === "" && esManana);

    if (usarMenuDomingo) {
      coleccion = "MENU_DOMINGO";
      mensaje = "☀️ Menú Dominical — Tamales y café ☕";
    } else {
      coleccion = "MENU";
      mensaje = "🌙 Menú Nocturno — Broaster y combinados 🍗🍟";
    }
  } else {
    // 🟩 Lunes a sábado
    coleccion = "MENU";
    mensaje = "🍽️ Menú Diario — Broaster y combinados 🍗🍟";
  }

  try {
    // 🔹 Leer Firestore sin índices
    const snapshot = await getDocs(collection(db, coleccion));
    let menu = snapshot.docs.map((doc) => doc.data());

    // 🔹 Filtrar solo categorías válidas
    menu = menu.filter(
      (item) =>
        item.category &&
        item.category.trim() !== "" &&
        item.category !== "Platos"
    );

    // 🔹 Aplicar orden fijo de categorías
    const ordenFijo = [
      "Broaster",
      "Mostribroaster",
      "Salchibroaster",
      "Salchipapa",
      "Hamburguesas",
      "Chaufas",
      "Adicional",
      "Bebidas",
      "Bebidas Calientes",
    ];

    menu.sort((a, b) => {
      const iA = ordenFijo.indexOf(a.category);
      const iB = ordenFijo.indexOf(b.category);
      return (iA === -1 ? 999 : iA) - (iB === -1 ? 999 : iB);
    });

    return { menu, mensaje };
  } catch (error) {
    console.error("❌ Error obteniendo menú:", error);
    return { menu: [], mensaje: "⚠️ Error cargando menú" };
  }
}
