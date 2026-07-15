import React, { useState } from "react";
import { Product, UserProfile } from "../types";
import { executeTransaction } from "../lib/db-helper";
import { Search, ShoppingCart, Info, Sparkles, Plus, Minus, Lock, CheckCircle } from "lucide-react";

interface InventoryListProps {
  products: Product[];
  profile: UserProfile | null;
  onOpenAuth: () => void;
}

const CATEGORIES = [
  "All Items",
  "Grains & Rice",
  "Pulses & Lentils",
  "Vegetables",
  "Dairy & Oils",
  "Spices & Masala",
];

export default function InventoryList({ products, profile, onOpenAuth }: InventoryListProps) {
  const [selectedCategory, setSelectedCategory] = useState("All Items");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Track quantities selected for buying
  const [buyQuantities, setBuyQuantities] = useState<{ [productId: string]: number }>({});
  const [purchaseErrors, setPurchaseErrors] = useState<{ [productId: string]: string | null }>({});
  const [purchaseSuccesses, setPurchaseSuccesses] = useState<{ [productId: string]: boolean }>({});
  const [loadingStates, setLoadingStates] = useState<{ [productId: string]: boolean }>({});

  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === "All Items" || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleQtyChange = (productId: string, val: number, max: number) => {
    const current = buyQuantities[productId] || 1;
    const next = Math.max(1, Math.min(max, current + val));
    setBuyQuantities({
      ...buyQuantities,
      [productId]: next,
    });
    setPurchaseErrors({ ...purchaseErrors, [productId]: null });
  };

  const handlePurchase = async (product: Product) => {
    if (!profile) {
      onOpenAuth();
      return;
    }

    const qty = buyQuantities[product.id] || 1;
    setLoadingStates((prev) => ({ ...prev, [product.id]: true }));
    setPurchaseErrors((prev) => ({ ...prev, [product.id]: null }));
    setPurchaseSuccesses((prev) => ({ ...prev, [product.id]: false }));

    try {
      await executeTransaction("purchase", product, qty, profile.email, profile);
      
      // Reset selected quantity and show success
      setBuyQuantities((prev) => ({ ...prev, [product.id]: 1 }));
      setPurchaseSuccesses((prev) => ({ ...prev, [product.id]: true }));
      
      // Clear success state after 3 seconds
      setTimeout(() => {
        setPurchaseSuccesses((prev) => ({ ...prev, [product.id]: false }));
      }, 3000);
    } catch (err: any) {
      console.error(err);
      setPurchaseErrors((prev) => ({ ...prev, [product.id]: err.message || "Purchase failed." }));
    } finally {
      setLoadingStates((prev) => ({ ...prev, [product.id]: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Category Tabs & Search Panel */}
      <div className="bg-[#16181A] rounded-2xl p-4 shadow-sm border border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search fresh groceries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-[#0C0D0E] bg-[#0C0D0E]/50 text-white transition-all"
          />
        </div>

        {/* Categories Scroller */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none justify-start md:justify-end">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all border ${
                selectedCategory === cat
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-[#0C0D0E] text-slate-300 border-white/5 hover:border-white/15 hover:bg-white/5"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Feed Grid */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-[#16181A] rounded-3xl border border-dashed border-white/5 p-8">
          <p className="text-slate-400 text-sm">No grocery items found in this category.</p>
          <p className="text-xs text-slate-500 mt-1">Try resetting filters or typing another keyword.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((p) => {
            const qtySelected = buyQuantities[p.id] || 1;
            const itemCost = p.price * qtySelected;
            const isOutOfStock = p.quantity <= 0;
            const success = purchaseSuccesses[p.id];
            const error = purchaseErrors[p.id];
            const loading = loadingStates[p.id];

            return (
              <div
                key={p.id}
                id={`product-card-${p.id}`}
                className="bg-[#16181A] rounded-2xl border border-white/5 shadow-md hover:shadow-xl hover:border-emerald-500/20 transition-all flex flex-col justify-between overflow-hidden relative group"
              >
                {/* Security Tag */}
                <div className="absolute top-3 left-3 z-10 bg-black/40 hover:bg-black/60 text-[9px] font-bold text-slate-400 uppercase px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md cursor-pointer transition-all border border-white/5">
                  <Lock className="w-2.5 h-2.5 text-emerald-400" />
                  Encrypted Details
                </div>

                {/* Card Header Media */}
                <div className="h-44 bg-gradient-to-br from-[#0C0D0E] to-[#16181A] flex items-center justify-center relative p-4 border-b border-white/5">
                  <span className="text-7xl select-none filter drop-shadow-[0_4px_12px_rgba(16,185,129,0.15)] group-hover:scale-110 transition-transform duration-300">
                    {p.image || "📦"}
                  </span>
                  
                  {/* Category Indicator */}
                  <span className="absolute bottom-3 right-3 bg-[#0C0D0E]/80 shadow-sm border border-white/10 text-[10px] font-bold text-emerald-400 px-2.5 py-0.5 rounded-md uppercase backdrop-blur-sm">
                    {p.category}
                  </span>
                </div>

                {/* Card Content Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-baseline justify-between mb-1.5">
                      <h3 className="font-serif font-bold text-lg text-white group-hover:text-emerald-400 transition-colors">
                        {p.name}
                      </h3>
                      <div className="text-right">
                        <span className="font-mono font-bold text-lg text-emerald-400">
                          ₹{p.price}
                        </span>
                        <span className="text-xs text-slate-400 font-medium lowercase">
                          /{p.unit}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                      {p.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-white/5">
                    {/* Stock status */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium">Availability</span>
                      {isOutOfStock ? (
                        <span className="font-bold text-red-400 bg-red-950/20 px-2.5 py-0.5 rounded-md border border-red-500/20">
                          Out of Stock
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-300 bg-[#0C0D0E] px-2.5 py-0.5 rounded-md border border-white/5">
                          {p.quantity} {p.unit}s remaining
                        </span>
                      )}
                    </div>

                    {/* Quantity selectors & buy button */}
                    {!isOutOfStock && (
                      <div className="space-y-2">
                        {/* Interactive Quantity Counter */}
                        <div className="flex items-center justify-between gap-2 bg-[#0C0D0E] p-1.5 rounded-xl border border-white/5">
                          <span className="text-[10px] uppercase font-bold text-slate-500 pl-2">
                            Select Qty
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleQtyChange(p.id, -1, p.quantity)}
                              className="w-7 h-7 bg-[#16181A] hover:bg-white/5 text-slate-300 rounded-lg flex items-center justify-center font-bold transition-all border border-white/5 active:scale-95"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono font-bold text-slate-200 text-sm min-w-8 text-center">
                              {qtySelected} {p.unit}
                            </span>
                            <button
                              onClick={() => handleQtyChange(p.id, 1, p.quantity)}
                              className="w-7 h-7 bg-[#16181A] hover:bg-white/5 text-slate-300 rounded-lg flex items-center justify-center font-bold transition-all border border-white/5 active:scale-95"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Error Indicator */}
                        {error && (
                          <p className="text-[10px] text-red-400 font-semibold bg-red-950/20 py-1.5 px-2.5 rounded-lg border border-red-500/20">
                            ⚠ {error}
                          </p>
                        )}

                        {/* Purchase Feedback Button */}
                        <button
                          onClick={() => handlePurchase(p)}
                          disabled={loading}
                          className={`w-full py-2.5 px-3 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer ${
                            success
                              ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/20"
                              : "bg-emerald-700 hover:bg-emerald-600 text-white shadow-md shadow-emerald-950/40 border border-emerald-500/30"
                          } active:scale-[0.98]`}
                        >
                          {loading ? (
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                          ) : success ? (
                            <>
                              <CheckCircle className="w-4 h-4" /> Ordered Successfully!
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3.5 h-3.5" />
                              {profile
                                ? `Order ${qtySelected} ${p.unit} (₹${itemCost.toLocaleString()})`
                                : "Sign in to Order"}
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
