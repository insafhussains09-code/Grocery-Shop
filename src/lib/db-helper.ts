import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
} from "firebase/firestore";
import { db } from "./firebase";
import { Product, Transaction, UserProfile } from "../types";
import { encryptText, decryptText } from "./crypto";

// Initial grocery store inventory for seeding
const INITIAL_PRODUCTS: Omit<Product, "id">[] = [
  {
    name: "Premium Ponni Rice",
    price: 54,
    quantity: 150,
    unit: "kg",
    category: "Grains & Rice",
    description: "High-quality steam Ponni rice, aged and polished. Sourced fresh from local mills in Thanjavur.",
    image: "🌾",
  },
  {
    name: "Toor Dal (Pigeon Peas)",
    price: 145,
    quantity: 80,
    unit: "kg",
    category: "Pulses & Lentils",
    description: "Premium unpolished yellow Toor Dal, high protein and rich in authentic taste.",
    image: "🥣",
  },
  {
    name: "Organic Red Onions",
    price: 45,
    quantity: 120,
    unit: "kg",
    category: "Vegetables",
    description: "Firm, crisp red onions brought directly by the shop owner from the nearby farm markets.",
    image: "🧅",
  },
  {
    name: "Fresh Country Tomatoes",
    price: 35,
    quantity: 50,
    unit: "kg",
    category: "Vegetables",
    description: "Bright red, juicy vine-ripened tomatoes, plucked fresh and chemical-free.",
    image: "🍅",
  },
  {
    name: "Pure Cow Ghee",
    price: 680,
    quantity: 30,
    unit: "liter",
    category: "Dairy & Oils",
    description: "Traditional golden cow ghee, double refined with a rich homemade aroma.",
    image: "🧈",
  },
  {
    name: "Green Cardamom (Elaichi)",
    price: 180,
    quantity: 45,
    unit: "packet",
    category: "Spices & Masala",
    description: "Extra-large handpicked green cardamom capsules, full of rich flavor and aroma.",
    image: "🌱",
  },
  {
    name: "Gold Winner Sunflower Oil",
    price: 135,
    quantity: 60,
    unit: "liter",
    category: "Dairy & Oils",
    description: "Healthy cooking oil enriched with Vitamins A and D, ideal for daily household frying.",
    image: "🍾",
  },
  {
    name: "Washed Potatoes",
    price: 40,
    quantity: 90,
    unit: "kg",
    category: "Vegetables",
    description: "Grade-A clean mud-free potatoes, perfect for making delicious curries and fries.",
    image: "🥔",
  },
];

const PRODUCTS_COLLECTION = "products";
const TRANSACTIONS_COLLECTION = "transactions";
const USERS_COLLECTION = "users";

/**
 * Seed the database with initial products if it's currently empty.
 */
export async function seedDatabaseIfEmpty() {
  try {
    const productsRef = collection(db, PRODUCTS_COLLECTION);
    const snap = await getDocs(query(productsRef, limit(1)));
    
    if (snap.empty) {
      console.log("Database is empty. Seeding initial products...");
      for (const prod of INITIAL_PRODUCTS) {
        const docRef = doc(productsRef);
        const encryptedDesc = encryptText(prod.description);
        await setDoc(docRef, {
          ...prod,
          id: docRef.id,
          encryptedDescription: encryptedDesc,
          isEncrypted: true,
        });
      }
      console.log("Database successfully seeded.");
    }
  } catch (error) {
    console.error("Error checking or seeding database:", error);
  }
}

/**
 * Real-time listener for the products inventory.
 */
export function listenToProducts(callback: (products: Product[]) => void) {
  const productsRef = collection(db, PRODUCTS_COLLECTION);
  return onSnapshot(productsRef, (snapshot) => {
    const list: Product[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data() as Product;
      
      // Decrypt the description if it's marked as encrypted, but fallback to unencrypted field
      let desc = data.description;
      if (data.isEncrypted && data.encryptedDescription) {
        try {
          desc = decryptText(data.encryptedDescription);
        } catch (e) {
          desc = data.description || "Secure Item Details";
        }
      }
      
      list.push({
        ...data,
        id: doc.id,
        description: desc,
      });
    });
    callback(list);
  }, (err) => {
    console.error("Firestore listen to products failed:", err);
  });
}

/**
 * Create or update a product in inventory (Supports toggling encryption)
 */
export async function saveProduct(product: Partial<Product> & { id?: string }) {
  const productsRef = collection(db, PRODUCTS_COLLECTION);
  const docRef = product.id ? doc(productsRef, product.id) : doc(productsRef);
  
  const id = docRef.id;
  const description = product.description || "";
  const encryptedDescription = encryptText(description);

  const productData = {
    ...product,
    id,
    description, // fallback
    encryptedDescription,
    isEncrypted: true, // Always store descriptions encrypted in Firestore for maximum privacy
  };

  await setDoc(docRef, productData, { merge: true });
  return id;
}

/**
 * Log a transaction and update the product inventory.
 */
export async function executeTransaction(
  type: "purchase" | "restock",
  product: Product,
  qty: number,
  userEmail: string,
  userProfile?: UserProfile | null
) {
  if (qty <= 0) throw new Error("Quantity must be greater than zero");

  const finalQty = type === "purchase" ? product.quantity - qty : product.quantity + qty;
  if (finalQty < 0) {
    throw new Error(`Insufficient stock for ${product.name}. Only ${product.quantity} ${product.unit} left.`);
  }

  const cost = product.price * qty;

  // Deduct/Add from/to user balance if customer
  if (type === "purchase" && userProfile && userProfile.role === "customer") {
    if (userProfile.balance < cost) {
      throw new Error(`Insufficient account balance! This transaction costs ₹${cost}, but you only have ₹${userProfile.balance}.`);
    }
    const userRef = doc(db, USERS_COLLECTION, userProfile.uid);
    await updateDoc(userRef, {
      balance: userProfile.balance - cost,
    });
  }

  // Update product stock in Firestore
  const productRef = doc(db, PRODUCTS_COLLECTION, product.id);
  await updateDoc(productRef, {
    quantity: finalQty,
  });

  // Log transaction details
  const txRef = collection(db, TRANSACTIONS_COLLECTION);
  const newTx: Omit<Transaction, "id"> = {
    type,
    productId: product.id,
    productName: product.name,
    quantity: qty,
    unit: product.unit,
    amount: cost,
    timestamp: new Date().toISOString(),
    userEmail,
  };

  const loggedDoc = await addDoc(txRef, newTx);
  return loggedDoc.id;
}

/**
 * Listen to global transaction logs.
 */
export function listenToTransactions(callback: (txs: Transaction[]) => void) {
  const txRef = collection(db, TRANSACTIONS_COLLECTION);
  // Sort by timestamp descending
  return onSnapshot(txRef, (snapshot) => {
    const list: Transaction[] = [];
    snapshot.forEach((doc) => {
      list.push({
        id: doc.id,
        ...doc.data(),
      } as Transaction);
    });
    // Sort descending manually in case composite index isn't ready
    list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    callback(list);
  });
}

/**
 * Listen to user profile.
 */
export function listenToUserProfile(uid: string, callback: (profile: UserProfile | null) => void) {
  const userRef = doc(db, USERS_COLLECTION, uid);
  return onSnapshot(userRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as UserProfile);
    } else {
      callback(null);
    }
  });
}

/**
 * Create or initialize user profile.
 */
export async function initializeUserProfile(uid: string, email: string, role: "customer" | "owner") {
  const userRef = doc(db, USERS_COLLECTION, uid);
  // Customers start with ₹2000 for simulation purchases, Owners start with ₹0
  const initialBalance = role === "customer" ? 2000 : 100000;
  
  await setDoc(userRef, {
    uid,
    email,
    role,
    balance: initialBalance,
  }, { merge: true });
}

/**
 * Deposit funds into user profile.
 */
export async function addFundsToUser(uid: string, currentBalance: number, amount: number) {
  const userRef = doc(db, USERS_COLLECTION, uid);
  await updateDoc(userRef, {
    balance: currentBalance + amount,
  });
}
