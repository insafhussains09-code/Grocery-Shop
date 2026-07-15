import React, { useState } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { initializeUserProfile } from "../lib/db-helper";
import { X, Lock, Mail, ShieldAlert, Sparkles, User, ShoppingBag } from "lucide-react";

interface AuthModalProps {
  onClose: () => void;
}

export default function AuthModal({ onClose }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "owner">("customer");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        // Create user
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        // Store profile in Firestore
        await initializeUserProfile(user.uid, email, role);
      } else {
        // Sign in
        await signInWithEmailAndPassword(auth, email, password);
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/email-already-in-use") {
        setError("This email address is already in use.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else if (err.code === "auth/invalid-credential") {
        setError("Invalid email or password. Please try again.");
      } else if (err.code === "auth/operation-not-allowed") {
        setError(
          "Email/Password authentication is not enabled in your Firebase Console. Please go to your Firebase Console > Authentication > Sign-in method, and enable 'Email/Password' to register or log in."
        );
      } else {
        setError(err.message || "Authentication failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#16181A] rounded-2xl shadow-2xl max-w-md w-full border border-white/5 overflow-hidden relative text-slate-200">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#16181A] to-[#0C0D0E] p-6 text-white text-left relative border-b border-white/5">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white p-1 hover:bg-white/10 rounded-full transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-bold tracking-widest uppercase text-emerald-300">
              R.S. Mangalam Store
            </span>
          </div>
          <h2 className="font-serif font-bold text-2xl">
            {isSignUp ? "Create Secure Account" : "Welcome Back"}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Access inventory, place secure orders, and sync your profile with AI Store Assistant.
          </p>
        </div>

        {/* Form Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-950/20 border border-red-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-red-400">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Authentication Alert</p>
                <p className="opacity-90">{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selection (Only shown during Sign Up) */}
            {isSignUp && (
              <div className="bg-[#0C0D0E] p-3 rounded-xl border border-white/5">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Select Your Profile Role
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("customer")}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                      role === "customer"
                        ? "bg-[#10b981] text-white border-emerald-500/20 shadow-sm"
                        : "bg-[#16181A] text-slate-400 border-white/5 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("owner")}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                      role === "owner"
                        ? "bg-[#10b981] text-white border-emerald-500/20 shadow-sm"
                        : "bg-[#16181A] text-slate-400 border-white/5 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Shop Owner
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-2 text-center">
                  {role === "customer"
                    ? "✨ Customers start with ₹2,000 loaded to purchase groceries."
                    : "🔒 Owners have administrative permissions to edit prices & restock items."}
                </p>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-white/10 bg-[#0C0D0E] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  placeholder="e.g. name@example.com"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-white/10 bg-[#0C0D0E] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  placeholder="Minimum 6 characters"
                  required
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/50 text-white text-sm font-semibold rounded-lg shadow-md shadow-emerald-950/40 border border-emerald-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {isSignUp ? "Create Secure Account" : "Secure Sign In"}
                </>
              )}
            </button>
          </form>

          {/* Tab Switcher */}
          <div className="mt-5 text-center text-xs text-slate-500 border-t border-white/5 pt-4">
            {isSignUp ? (
              <p>
                Already have an account?{" "}
                <button
                  onClick={() => {
                    setIsSignUp(false);
                    setError(null);
                  }}
                  className="font-bold text-emerald-400 hover:underline cursor-pointer"
                >
                  Sign In here
                </button>
              </p>
            ) : (
              <p>
                New to the shop?{" "}
                <button
                  onClick={() => {
                    setIsSignUp(true);
                    setError(null);
                  }}
                  className="font-bold text-emerald-400 hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
