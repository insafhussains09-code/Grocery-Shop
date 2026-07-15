import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./lib/firebase";
import {
  seedDatabaseIfEmpty,
  listenToProducts,
  listenToTransactions,
  listenToUserProfile,
} from "./lib/db-helper";
import { Product, Transaction, UserProfile } from "./types";
import Navbar from "./components/Navbar";
import AuthModal from "./components/AuthModal";
import InventoryList from "./components/InventoryList";
import OwnerDashboard from "./components/OwnerDashboard";
import Chatbot from "./components/Chatbot";
import { Shield, LayoutDashboard, Store, Sparkles, KeyRound, MapPin, Lock } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // View mode toggles for Shop Owners
  const [showOwnerSuite, setShowOwnerSuite] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initialize and Seed Firestore DB
  useEffect(() => {
    const initializeApp = async () => {
      // Seed database if empty
      await seedDatabaseIfEmpty();

      // Listen to Real-time Inventory list
      const unsubscribeProducts = listenToProducts((list) => {
        setProducts(list);
        setLoading(false);
      });

      // Listen to Real-time Global Transaction logs
      const unsubscribeTxs = listenToTransactions((list) => {
        setTransactions(list);
      });

      return () => {
        unsubscribeProducts();
        unsubscribeTxs();
      };
    };

    initializeApp();
  }, []);

  // Sync Auth State & Profiles
  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Sync user profile from Firestore in real-time
        unsubscribeProfile = listenToUserProfile(currentUser.uid, (p) => {
          setProfile(p);
          // If the logged in user is an owner, default their view to owner suite
          if (p?.role === "owner") {
            setShowOwnerSuite(true);
          } else {
            setShowOwnerSuite(false);
          }
        });
      } else {
        setProfile(null);
        setShowOwnerSuite(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Error signing out:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0D0E] text-slate-200 font-sans flex flex-col justify-between selection:bg-emerald-500/30 selection:text-emerald-200">
      <div className="flex-1 pb-16">
        {/* Navigation bar */}
        <Navbar
          user={user}
          profile={profile}
          onOpenAuth={() => setShowAuthModal(true)}
          onSignOut={handleSignOut}
        />

        {/* Hero Section Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#111315] to-[#16181A] text-white py-12 px-6 md:px-12 text-center border-b border-white/5">
          {/* Subtle decorative grid/lights */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff05_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>
          
          <div className="max-w-4xl mx-auto relative z-10 space-y-4">
            <div className="inline-flex items-center gap-1.5 bg-emerald-950/40 text-emerald-300 text-xs font-semibold px-3 py-1 rounded-full border border-emerald-500/20 backdrop-blur-md">
              <MapPin className="w-3.5 h-3.5" /> Main Road, R.S. Mangalam, India
            </div>
            
            <h2 className="font-serif font-extrabold text-3xl md:text-5xl tracking-tight text-white">
              Fresh Daily Groceries, <br className="sm:hidden" /> Secured with AI
            </h2>
            
            <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed font-light">
              We source high-quality premium Ponni rice, unpolished pulses, organic country vegetables, and spices. All database parameters are kept safe with end-to-end payload encryption.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs">
              <span className="flex items-center gap-1 text-emerald-400">
                <Lock className="w-3.5 h-3.5" /> AES Payload Encrypted
              </span>
              <span className="text-white/10">•</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <Shield className="w-3.5 h-3.5" /> Secure Firebase Auth
              </span>
              <span className="text-white/10">•</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" /> Real-time Stock Sync
              </span>
            </div>
          </div>
        </div>

        {/* Main Workspace Frame */}
        <main className="max-w-7xl mx-auto px-4 py-8 md:px-8 space-y-8">
          {/* Dashboard Toggle for Shop Owners */}
          {profile?.role === "owner" && (
            <div className="bg-[#16181A] border border-emerald-500/20 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-slate-200">
                <Shield className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-semibold">
                  You are logged in as the **Shop Owner**. You have full admin access.
                </span>
              </div>
              <button
                onClick={() => setShowOwnerSuite(!showOwnerSuite)}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-4 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer border border-emerald-500/30"
              >
                {showOwnerSuite ? (
                  <>
                    <Store className="w-4 h-4" /> Go to Customer View
                  </>
                ) : (
                  <>
                    <LayoutDashboard className="w-4 h-4" /> Open Owner Suite
                  </>
                )}
              </button>
            </div>
          )}

          {/* Loading States */}
          {loading ? (
            <div className="text-center py-20 space-y-3">
              <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-sm font-medium text-slate-400 animate-pulse">Syncing store inventory...</p>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Owner Suite Area */}
              {profile?.role === "owner" && showOwnerSuite ? (
                <div className="animate-fade-in">
                  <OwnerDashboard
                    products={products}
                    transactions={transactions}
                    profile={profile}
                  />
                </div>
              ) : (
                /* Customer Catalog Area */
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-xl text-white">
                      Explore Store Catalog
                    </h3>
                    <span className="text-xs text-slate-400 font-medium font-mono bg-[#16181A] border border-white/5 py-1 px-3 rounded-full">
                      {products.length} Products Available
                    </span>
                  </div>
                  <InventoryList
                    products={products}
                    profile={profile}
                    onOpenAuth={() => setShowAuthModal(true)}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Footer Branding */}
      <footer className="bg-[#0C0D0E] border-t border-white/5 py-8 text-center text-xs text-slate-500 space-y-2 mt-auto">
        <p className="font-serif font-semibold text-slate-400">
          R.S. Mangalam Grocery & Co.
        </p>
        <p className="text-[10px] uppercase tracking-widest text-slate-600">
          Main Road, R.S. Mangalam • Secure AES-XOR Storage Protocol
        </p>
      </footer>

      {/* Floating Interactive AI Assistant (With real-time product list linked) */}
      <Chatbot inventory={products} />

      {/* Authentication Modal Popup */}
      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}
    </div>
  );
}
