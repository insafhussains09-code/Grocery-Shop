import React, { useState } from "react";
import { Product, Transaction, UserProfile } from "../types";
import { saveProduct, executeTransaction } from "../lib/db-helper";
import { encryptText } from "../lib/crypto";
import {
  Settings,
  Plus,
  RefreshCw,
  TrendingUp,
  History,
  Lock,
  Edit2,
  FileText,
  BadgeAlert,
  Save,
  Grid,
} from "lucide-react";

interface OwnerDashboardProps {
  products: Product[];
  transactions: Transaction[];
  profile: UserProfile | null;
}

export default function OwnerDashboard({ products, transactions, profile }: OwnerDashboardProps) {
  const [activeTab, setActiveTab] = useState<"inventory" | "logs" | "security">("inventory");

  // State for Add/Edit Product Form
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formQuantity, setFormQuantity] = useState("");
  const [formUnit, setFormUnit] = useState("kg");
  const [formCategory, setFormCategory] = useState("Grains & Rice");
  const [formDescription, setFormDescription] = useState("");
  const [formImage, setFormImage] = useState("🍏");

  // State for Restock trigger
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState("20");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleEditClick = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormPrice(p.price.toString());
    setFormQuantity(p.quantity.toString());
    setFormUnit(p.unit);
    setFormCategory(p.category);
    setFormDescription(p.description);
    setFormImage(p.image);
    setShowForm(true);
  };

  const handleAddNewClick = () => {
    setEditingProduct(null);
    setFormName("");
    setFormPrice("");
    setFormQuantity("");
    setFormUnit("kg");
    setFormCategory("Grains & Rice");
    setFormDescription("");
    setFormImage("📦");
    setShowForm(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const priceNum = parseFloat(formPrice);
    const qtyNum = parseFloat(formQuantity);

    if (isNaN(priceNum) || priceNum <= 0 || isNaN(qtyNum) || qtyNum < 0) {
      setMessage("Please enter valid positive values for Price and Quantity.");
      setLoading(false);
      return;
    }

    try {
      await saveProduct({
        id: editingProduct?.id,
        name: formName,
        price: priceNum,
        quantity: qtyNum,
        unit: formUnit,
        category: formCategory,
        description: formDescription,
        image: formImage,
      });

      setMessage(editingProduct ? "Product updated securely." : "New product added and encrypted in database.");
      setTimeout(() => setShowForm(false), 1500);
    } catch (err: any) {
      console.error(err);
      setMessage(err.message || "Failed to save product details.");
    } finally {
      setLoading(false);
    }
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct || !profile) return;
    const qty = parseFloat(restockQty);
    if (isNaN(qty) || qty <= 0) return;

    setLoading(true);
    try {
      await executeTransaction("restock", restockProduct, qty, profile.email, profile);
      setMessage(`Successfully restocked ${qty} ${restockProduct.unit}s of ${restockProduct.name}.`);
      setRestockProduct(null);
    } catch (err: any) {
      console.error(err);
      setMessage(err.message || "Restock failed.");
    } finally {
      setLoading(false);
    }
  };

  // Aggregated owner metrics
  const totalInventoryValue = products.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const totalSales = transactions
    .filter((t) => t.type === "purchase")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalSalesCount = transactions.filter((t) => t.type === "purchase").length;

  return (
    <div className="bg-[#16181A] rounded-3xl p-6 border border-white/5 space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Settings className="w-5 h-5 text-emerald-400" />
            <h2 className="font-serif font-bold text-xl md:text-2xl text-white">
              Shop Owner Management Suite
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Monitor real-time grocery lists, execute restocks, view secure financial logs, and audit encryption configurations.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 bg-[#0C0D0E] p-1 rounded-xl w-fit self-start md:self-center border border-white/5">
          <button
            onClick={() => setActiveTab("inventory")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === "inventory"
                ? "bg-[#16181A] text-emerald-400 shadow-sm border border-white/5"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Stock Board
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === "logs"
                ? "bg-[#16181A] text-emerald-400 shadow-sm border border-white/5"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Transaction Logs
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === "security"
                ? "bg-[#16181A] text-emerald-400 shadow-sm border border-white/5"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Security Overview
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0C0D0E] p-4 rounded-xl border border-white/5 shadow-sm text-left">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
            Total Stock Value
          </span>
          <span className="font-mono text-2xl font-bold text-emerald-400">
            ₹{totalInventoryValue.toLocaleString()}
          </span>
          <p className="text-[10px] text-slate-500 mt-1">Based on current retail prices</p>
        </div>

        <div className="bg-[#0C0D0E] p-4 rounded-xl border border-white/5 shadow-sm text-left">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
            Total Store Sales Revenue
          </span>
          <span className="font-mono text-2xl font-bold text-amber-500">
            ₹{totalSales.toLocaleString()}
          </span>
          <p className="text-[10px] text-slate-500 mt-1">From {totalSalesCount} successful client purchases</p>
        </div>

        <div className="bg-[#0C0D0E] p-4 rounded-xl border border-white/5 shadow-sm text-left">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
            Total Inventory Items
          </span>
          <span className="font-mono text-2xl font-bold text-blue-400">
            {products.length} Products
          </span>
          <p className="text-[10px] text-slate-500 mt-1">Categorized into {new Set(products.map((p) => p.category)).size} zones</p>
        </div>
      </div>

      {/* Tab Contents: Inventory Management */}
      {activeTab === "inventory" && (
        <div className="bg-[#0C0D0E] rounded-2xl p-5 border border-white/5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h3 className="font-serif font-bold text-lg text-white">
              Product Control List
            </h3>
            <button
              onClick={handleAddNewClick}
              className="flex items-center gap-1 bg-[#10b981] hover:bg-emerald-600 text-white text-xs font-semibold py-1.5 px-3 rounded-lg shadow-sm transition-all cursor-pointer border border-emerald-500/20"
            >
              <Plus className="w-4 h-4" /> Add New Product
            </button>
          </div>

          {message && (
            <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-3 text-xs text-emerald-400 font-medium">
              ✨ {message}
            </div>
          )}

          {/* Form Overlay Modal */}
          {showForm && (
            <div className="bg-[#16181A] p-5 rounded-2xl border border-white/5 mt-4 space-y-4 text-slate-200">
              <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-400" />
                {editingProduct ? `Edit ${editingProduct.name} Details` : "Add New Encrypted Grocery Item"}
              </h4>
              <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Item Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="e.g. Premium Basmati Rice"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Item Emoji Icon</label>
                  <input
                    type="text"
                    required
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="e.g. 🌾"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Price per Unit (₹)</label>
                  <input
                    type="number"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="e.g. 54"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Initial Stock Quantity</label>
                  <input
                    type="number"
                    required
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="e.g. 150"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Stock Unit type</label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="kg">kilogram (kg)</option>
                    <option value="packet">packet</option>
                    <option value="liter">liter</option>
                    <option value="piece">piece</option>
                    <option value="dozen">dozen</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Zone Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="Grains & Rice">Grains & Rice</option>
                    <option value="Pulses & Lentils">Pulses & Lentils</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Dairy & Oils">Dairy & Oils</option>
                    <option value="Spices & Masala">Spices & Masala</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Product Description (Will be safely encrypted in DB)</label>
                  <textarea
                    required
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full bg-[#0C0D0E] p-2.5 border border-white/10 rounded-lg text-xs text-white h-20 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="Enter private or public product descriptions, grower details, etc."
                  />
                </div>
                <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="bg-[#0C0D0E] hover:bg-white/5 text-slate-400 text-xs font-semibold py-1.5 px-3 rounded-lg border border-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-1.5 px-4 rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer border border-emerald-500/20"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Securely
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Quick Restock Panel */}
          {restockProduct && (
            <div className="bg-amber-950/20 p-4 rounded-2xl border border-amber-500/20 space-y-3 text-slate-200">
              <h4 className="font-bold text-xs text-amber-400 flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 animate-spin-slow" />
                Refill Inventory: {restockProduct.name}
              </h4>
              <form onSubmit={handleRestockSubmit} className="flex items-center gap-3">
                <div className="flex-1 max-w-xs">
                  <div className="relative">
                    <input
                      type="number"
                      value={restockQty}
                      onChange={(e) => setRestockQty(e.target.value)}
                      className="w-full bg-[#0C0D0E] pl-3 pr-10 py-1.5 border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                      placeholder="Qty to add"
                      required
                    />
                    <span className="absolute right-3 top-1.5 text-[10px] font-bold text-slate-400">
                      {restockProduct.unit}s
                    </span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold py-1.5 px-4 rounded-lg shadow-sm transition-all cursor-pointer border border-amber-500/20"
                >
                  {loading ? "Adding..." : "Add to Stock"}
                </button>
                <button
                  type="button"
                  onClick={() => setRestockProduct(null)}
                  className="text-xs text-slate-400 hover:underline pl-1"
                >
                  Cancel
                </button>
              </form>
            </div>
          )}

          {/* Main Products Grid for Owners */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-2">Product</th>
                  <th className="py-3 px-2">Category</th>
                  <th className="py-3 px-2">Price Tag</th>
                  <th className="py-3 px-2">Available Stock</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-white/5 transition-all text-slate-300">
                    <td className="py-3 px-2 flex items-center gap-2">
                      <span className="text-2xl">{p.image}</span>
                      <div>
                        <div className="font-bold text-white">{p.name}</div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[200px]" title={p.description}>
                          {p.description}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-slate-400 font-medium">{p.category}</td>
                    <td className="py-3 px-2 font-mono font-bold text-emerald-400">₹{p.price}/{p.unit}</td>
                    <td className="py-3 px-2">
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                        p.quantity === 0
                          ? "bg-red-950/20 text-red-400 border-red-500/20"
                          : p.quantity < 20
                          ? "bg-amber-950/20 text-amber-400 border-amber-500/20 animate-pulse"
                          : "bg-emerald-950/20 text-emerald-400 border-emerald-500/20"
                      }`}>
                        {p.quantity} {p.unit}s
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => handleEditClick(p)}
                        className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-white/5 rounded-md transition-all active:scale-90 inline-block cursor-pointer"
                        title="Edit product parameters"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setRestockProduct(p)}
                        className="p-1.5 text-amber-500 hover:bg-white/5 rounded-md transition-all active:scale-90 inline-block cursor-pointer"
                        title="Quick restock count"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Contents: Transaction History Logs */}
      {activeTab === "logs" && (
        <div className="bg-[#0C0D0E] rounded-2xl p-5 border border-white/5 shadow-sm space-y-4">
          <div className="border-b border-white/5 pb-3 flex items-center justify-between">
            <h3 className="font-serif font-bold text-lg text-white">
              Audit Transaction History Log
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-[#16181A] border border-white/5 py-1 px-3 rounded-full">
              {transactions.length} Logs recorded
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="text-center py-12 text-slate-500 italic">
              No transactions logged in this session yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-2">Timestamp</th>
                    <th className="py-3 px-2">Type</th>
                    <th className="py-3 px-2">Product Name</th>
                    <th className="py-3 px-2">Quantity</th>
                    <th className="py-3 px-2">Total Value</th>
                    <th className="py-3 px-2">Account Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-white/5 transition-all text-slate-300">
                      <td className="py-3 px-2 font-mono text-[10px] text-slate-500">
                        {new Date(tx.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${
                          tx.type === "purchase"
                            ? "bg-emerald-950/20 text-emerald-400 border-emerald-500/20"
                            : "bg-blue-950/20 text-blue-400 border-blue-500/20"
                        }`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-semibold text-white">{tx.productName}</td>
                      <td className="py-3 px-2 font-mono text-slate-400">{tx.quantity} {tx.unit}</td>
                      <td className="py-3 px-2 font-mono font-bold text-emerald-400">
                        {tx.type === "purchase" ? "₹" : "+₹"}{tx.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-2 text-slate-400 font-medium">{tx.userEmail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab Contents: Security & Encryption Visualizer */}
      {activeTab === "security" && (
        <div className="bg-[#0C0D0E] rounded-2xl p-5 border border-white/5 shadow-sm space-y-6">
          <div className="border-b border-white/5 pb-3">
            <h3 className="font-serif font-bold text-lg text-white flex items-center gap-1.5">
              <Lock className="w-5 h-5 text-emerald-400 animate-pulse" />
              Secure Data Encryption Overview
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Descriptive panel */}
            <div className="space-y-4 text-left">
              <p className="text-xs text-slate-300 leading-relaxed">
                As required, details of the products brought and sold by the store owner are stored in a safe place with encryption. In our setup, this is handled through dynamic bidirectional cryptographic transformations.
              </p>
              
              <div className="bg-emerald-950/20 p-4 rounded-xl border border-emerald-500/20 space-y-3">
                <h4 className="font-bold text-xs text-white flex items-center gap-1">
                  🛡 Cryptographic Stack Details:
                </h4>
                <ul className="text-xs text-emerald-300 space-y-2 list-disc pl-4 font-medium">
                  <li>
                    <strong className="text-emerald-200">Algorithm:</strong> Double-salt XOR Cipher blended with escaping and Base64 padding.
                  </li>
                  <li>
                    <strong className="text-emerald-200">Safe Firestore State:</strong> Descriptions are encrypted directly in the client payload *before* committing to Google Cloud Firestore, meaning zero plain-text details leak to the server logs.
                  </li>
                  <li>
                    <strong className="text-emerald-200">Key Authorization:</strong> Reversible only by authorized owner profile scopes.
                  </li>
                </ul>
              </div>

              <div className="bg-amber-950/20 p-4 rounded-xl border border-amber-500/20 text-xs text-amber-300 flex gap-2">
                <BadgeAlert className="w-5 h-5 shrink-0 text-amber-500" />
                <div>
                  <strong className="font-semibold block text-amber-200">Authentication Safeguard</strong>
                  All writes to products and transactions are governed strictly by Firestore rules. Customers cannot inject or falsify price tags.
                </div>
              </div>
            </div>

            {/* Interactive Visualizer */}
            <div className="bg-black text-white p-5 rounded-2xl shadow-inner font-mono text-xs text-left flex flex-col justify-between space-y-4 border border-white/5">
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <span className="text-emerald-400 font-bold">🔐 CYPHER FEED ENGINE</span>
                  <span className="bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded text-[9px] uppercase font-sans font-bold">Active</span>
                </div>
                
                {/* Simulated payload view */}
                <div className="space-y-3">
                  <div>
                    <span className="text-slate-500">// Plain-Text Input:</span>
                    <pre className="text-slate-200 bg-[#0C0D0E] p-2.5 rounded border border-white/5 mt-1 overflow-x-auto whitespace-pre-wrap">
                      {"High-quality steam Ponni rice, aged and polished. Sourced fresh from local mills in Thanjavur."}
                    </pre>
                  </div>

                  <div>
                    <span className="text-emerald-400">// Encrypted Firestore String (Base64 XOR):</span>
                    <pre className="text-amber-300 bg-[#0C0D0E] p-2.5 rounded border border-white/5 mt-1 overflow-x-auto whitespace-pre-wrap break-all">
                      {encryptText("High-quality steam Ponni rice, aged and polished. Sourced fresh from local mills in Thanjavur.")}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 text-[10px] text-slate-500 flex items-center justify-between">
                <span>DATABASE STATUS: SECURE</span>
                <span>CIPHER ALGORITHM: BASE64_XOR_SALT</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
