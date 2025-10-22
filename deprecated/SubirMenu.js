import { db } from "./firebaseConfig.js";
import { collection, setDoc, doc } from "firebase/firestore";


const menuItems = [
  // 🐔 BROASTER
  { id: "B01", name: "Alita", price: 10, category: "Broaster" },
  { id: "B02", name: "Pierna", price: 10, category: "Broaster" },
  { id: "B03", name: "Encuentro", price: 11, category: "Broaster" },
  { id: "B04", name: "Pecho", price: 13, category: "Broaster" },

  // 🍗 MOSTRIBROSTER
  { id: "M01", name: "Alita", price: 16, category: "Mostribroster" },
  { id: "M02", name: "Pierna", price: 16, category: "Mostribroster" },
  { id: "M03", name: "Encuentro", price: 18, category: "Mostribroster" },
  { id: "M04", name: "Pecho", price: 18, category: "Mostribroster" },
  { id: "M05", name: "Salchichaufa", price: 13, category: "Mostribroster" },

  // 🍟 SALCHIBROSTER
  { id: "S01", name: "Alita", price: 13, category: "Salchibroster" },
  { id: "S02", name: "Pierna", price: 13, category: "Salchibroster" },
  { id: "S03", name: "Encuentro", price: 15, category: "Salchibroster" },
  { id: "S04", name: "Pecho", price: 16, category: "Salchibroster" },

  // 🍟 SALCHIPAPA
  { id: "SP01", name: "Clásica", price: 7, category: "Salchipapa" },
  { id: "SP02", name: "Choripapa", price: 9, category: "Salchipapa" },
  { id: "SP03", name: "Especial", price: 10, category: "Salchipapa" },
  { id: "SP04", name: "Salchi-Mix", price: 12, category: "Salchipapa" },

  // 🍔 HAMBURGUESAS
  { id: "H01", name: "Hamburguesa carne", price: 5, category: "Hamburguesas" },
  { id: "H02", name: "Hamburguesa pollo", price: 5, category: "Hamburguesas" },
  { id: "H03", name: "Deshilachado", price: 6, category: "Hamburguesas" },
  { id: "H04", name: "Hamburguesa royal", price: 9, category: "Hamburguesas" },
  { id: "H05", name: "Hamburguesa queso/tocino", price: 9, category: "Hamburguesas" },
  { id: "H06", name: "Royal deshilachado", price: 10, category: "Hamburguesas" },
  { id: "H07", name: "Royal tocino", price: 11, category: "Hamburguesas" },

  // 🥤 BEBIDAS FRÍAS
  { id: "BEB01", name: "Pepsi cola 1.5L", price: 5, category: "Bebidas" },
  { id: "BEB02", name: "Coca cola de litro", price: 5, category: "Bebidas" },
  { id: "BEB03", name: "Inka cola de litro", price: 5, category: "Bebidas" },
  { id: "BEB04", name: "Gordita 600ml", price: 4, category: "Bebidas" },
  { id: "BEB05", name: "Coca cola 500ml", price: 3.5, category: "Bebidas" },
  { id: "BEB06", name: "Inka cola 500ml", price: 3.5, category: "Bebidas" },
  { id: "BEB07", name: "Chicha morada (jarra 1L)", price: 8, category: "Bebidas" },
  { id: "BEB08", name: "Chicha morada (vaso)", price: 2, category: "Bebidas" },

  // ☕ BEBIDAS CALIENTES
  { id: "BC01", name: "Café", price: 3, category: "Bebidas calientes" },
  { id: "BC02", name: "Anís", price: 2, category: "Bebidas calientes" },
  { id: "BC03", name: "Manzanilla", price: 2, category: "Bebidas calientes" },

  // 🍚 CHAUFA Y ADICIONALES
  { id: "C01", name: "Chaufa de pollo", price: 13, category: "Chaufa y adicionales" },
  { id: "C02", name: "Aeropuerto de pollo", price: 15, category: "Chaufa y adicionales" },
  { id: "C03", name: "Porción de arroz", price: 4, category: "Adicionales" },
  { id: "C04", name: "Porción de papas", price: 4, category: "Adicionales" },
  { id: "C05", name: "Adicional hotdog", price: 2, category: "Adicionales" },
  { id: "C06", name: "Adicional huevo", price: 1.5, category: "Adicionales" },
];

export async function subirMenu() {
  for (const item of menuItems) {
    const ref = doc(collection(db, "MENU"), item.id);
    await setDoc(ref, item);
    console.log(`✅ Subido: ${item.name}`);
  }
  console.log("🚀 Menú completo subido correctamente.");
}

subirMenu();
