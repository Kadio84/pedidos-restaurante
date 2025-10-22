import { db } from "./firebaseConfig";
import { collection, setDoc, doc } from "firebase/firestore";

const menuDomingo = [
  // ☀️ PERSONAL
  { id: "D01", name: "Pan con chicharrón + café", price: 15, category: "Personal" },

  // 🐷 CHICHARRONES
  { id: "D02", name: "¼ Kg Chicharrón + camote + cebolla + mote", price: 25, category: "Chicharrones" },
  { id: "D03", name: "½ Kg Chicharrón + camote + cebolla + mote", price: 50, category: "Chicharrones" },
  { id: "D04", name: "1 Kg Chicharrón + camote + cebolla + mote", price: 90, category: "Chicharrones" },
  { id: "D05", name: "Porción personal", price: 15, category: "Chicharrones" },

  // ☕ BEBIDAS Y MÁS
  { id: "D06", name: "Café pasado", price: 3, category: "Bebidas y más" },
  { id: "D07", name: "Anís / Manzanilla", price: 2, category: "Bebidas y más" },
  { id: "D08", name: "Chicha", price: 2, category: "Bebidas y más" },
  { id: "D09", name: "Jarra de chicha", price: 8, category: "Bebidas y más" },
  { id: "D10", name: "Porción de camote", price: 4, category: "Bebidas y más" },
  { id: "D11", name: "Pan", price: 0.5, category: "Bebidas y más" },
  { id: "D12", name: "Tamal de pollo", price: 3, category: "Bebidas y más" },
];

export async function subirMenuDomingo() {
  for (const item of menuDomingo) {
    const ref = doc(collection(db, "MENU_DOMINGO"), item.id);
    await setDoc(ref, item);
    console.log(`✅ Subido: ${item.name}`);
  }
  console.log("🚀 Menú dominical subido correctamente.");
}

subirMenuDomingo();
