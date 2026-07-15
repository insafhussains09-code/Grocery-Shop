export type UserRole = "owner" | "customer";

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  balance: number;
}

export interface Product {
  id: string;
  name: string;
  price: number; // in INR (₹)
  quantity: number;
  unit: string; // "kg", "packet", "liter", "piece" etc.
  category: string;
  description: string;
  encryptedDescription?: string; // stored encrypted if enabled
  image: string; // Emoji representing the grocery item
  isEncrypted?: boolean;
}

export interface Transaction {
  id: string;
  type: "purchase" | "restock";
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  amount: number;
  timestamp: string; // ISO string or timestamp
  userEmail: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}
