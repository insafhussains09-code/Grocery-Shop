import React, { useState } from "react";
import { ShoppingBag, Key, Plus, LogOut, LogIn, User, Sparkles } from "lucide-react";
import { UserProfile } from "../types";
import { addFundsToUser } from "../lib/db-helper";

interface NavbarProps {
  user: any;
  profile: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export default function Navbar({ user, profile, onOpenAuth, onSignOut }: NavbarProps) {
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [addAmount, setAddAmount] = useState("500");

  const handleAddFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const amount = parseFloat(addAmount);
    if (isNaN(amount) || amount <= 0) return;

    try {
      await addFundsToUser(profile.uid, profile.balance, amount);
      setShowAddFunds(false);
    } catch (err) {
      console.error("Error adding funds:", err);
    }
  };

  return (
    <nav className="bg-[#0C0D0E]/80 backdrop-blur-md border-b border-white/5 sticky top-0 z-40 px-4 py-3 md:px-8 shadow-md">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Branding */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-md border border-emerald-500/20">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif font-bold text-xl md:text-2xl text-white tracking-tight">
                R.S. Mangalam Grocery
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 bg-emerald-950/40 text-emerald-300 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <Sparkles className="w-3 h-3" /> AI Voice & Chat
              </span>
            </div>
            <p className="text-xs font-medium text-slate-400 tracking-wider">
              MAIN ROAD, R.S. MANGALAM
            </p>
          </div>
        </div>

        {/* User Actions */}
        <div className="flex items-center gap-3 flex-wrap justify-center">
          {user ? (
            <>
              {/* Profile & Role Badge */}
              <div className="flex items-center gap-2 bg-[#16181A] rounded-lg p-1.5 pr-3 border border-white/5">
                <div className="w-8 h-8 rounded-md bg-emerald-950/50 flex items-center justify-center text-emerald-400">
                  <User className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-slate-500 leading-none">
                    {profile?.role === "owner" ? "Shop Owner (Admin)" : "Customer"}
                  </div>
                  <div className="text-xs font-semibold text-slate-300 max-w-[120px] truncate">
                    {user.email}
                  </div>
                </div>
              </div>

              {/* Balance & Wallet (Only for Customers / Admin simulation) */}
              {profile && (
                <div className="flex items-center bg-emerald-950/30 rounded-lg py-1 px-3 border border-emerald-500/10 gap-2">
                  <div className="text-left">
                    <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider block">
                      Wallet Balance
                    </span>
                    <span className="font-mono font-bold text-emerald-300 text-sm">
                      ₹{profile.balance.toLocaleString()}
                    </span>
                  </div>
                  <button
                    onClick={() => setShowAddFunds(true)}
                    className="p-1 hover:bg-emerald-950 text-emerald-400 rounded-md transition-all active:scale-95"
                    title="Add simulated money"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Sign Out */}
              <button
                onClick={onSignOut}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-red-400 hover:bg-red-950/20 py-2 px-3 rounded-lg transition-all border border-transparent hover:border-red-950/30"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <>
              {/* Anonymous Access Notice */}
              <span className="text-xs text-slate-400 italic hidden md:inline">
                Sign in to place orders & customize dashboard
              </span>
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2 px-4 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer border border-emerald-500/20"
              >
                <LogIn className="w-4 h-4" />
                Sign In / Sign Up
              </button>
            </>
          )}
        </div>
      </div>

      {/* Add Funds Modal */}
      {showAddFunds && profile && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#16181A] rounded-2xl p-6 shadow-xl max-w-sm w-full border border-white/5 animate-scale-up text-slate-200">
            <h3 className="font-serif font-bold text-lg text-white mb-2">
              Add Demo Funds
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Top up your simulated wallet to purchase high-quality grocery items from R.S. Mangalam Store.
            </p>
            <form onSubmit={handleAddFunds} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                  Amount in Rupees (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="10"
                    max="10000"
                    value={addAmount}
                    onChange={(e) => setAddAmount(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 bg-[#0C0D0E] border border-white/10 rounded-lg text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Enter amount"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddFunds(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-white/5 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-md transition-all border border-emerald-500/20"
                >
                  Add Funds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </nav>
  );
}
