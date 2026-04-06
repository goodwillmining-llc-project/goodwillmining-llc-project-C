import React, { useState } from "react";
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "motion/react";
import { UserPlus, Mail, Lock, ShieldCheck, User } from "lucide-react";

const SignUp: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const isAdminEmail = email === "carlosmarcogps@goodwillminingllccompanyhotmail.org";

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const user = result.user;

      // Create initial profile
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: displayName || (isAdminEmail ? "System Administrator" : "Investor"),
        role: isAdminEmail ? "admin" : "user",
        balance: 0,
        referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
        twoFactorEnabled: false,
        kycStatus: isAdminEmail ? "approved" : "none",
        notificationPreferences: {
          priceAlerts: true,
          transactionConfirmations: true,
        },
        createdAt: serverTimestamp(),
      });

      navigate(isAdminEmail ? "/admin" : "/dashboard");
    } catch (err: any) {
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Please sign in.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setError("");
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const isAdminEmail = user.email === "carlosmarcogps@goodwillminingllccompanyhotmail.org";

      // Check if user profile exists
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (!userDoc.exists()) {
        // Create initial profile
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || (isAdminEmail ? "System Administrator" : "Investor"),
          role: isAdminEmail ? "admin" : "user",
          balance: 0,
          referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
          twoFactorEnabled: false,
          kycStatus: isAdminEmail ? "approved" : "none",
          notificationPreferences: {
            priceAlerts: true,
            transactionConfirmations: true,
          },
          createdAt: serverTimestamp(),
        });
      }

      navigate(isAdminEmail ? "/admin" : "/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-24">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass w-full max-w-md p-10 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 gold-gradient opacity-10 blur-3xl -mr-16 -mt-16" />
        
        <div className="text-center mb-10">
          <h1 className="text-4xl mb-2 italic">Join Goodwill</h1>
          <p className="text-stone-500 text-sm font-light tracking-widest uppercase">Strategic Investor Registration</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 mb-6 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSignUp} className="space-y-6 mb-8">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold flex items-center gap-2">
              <User size={12} /> Full Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
              placeholder="John Doe"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold flex items-center gap-2">
              <Mail size={12} /> Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
              placeholder="investor@example.com"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold flex items-center gap-2">
              <Lock size={12} /> Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-gold flex items-center justify-center gap-2"
          >
            {loading ? "CREATING ACCOUNT..." : <><UserPlus size={18} /> REGISTER</>}
          </button>
        </form>

        <div className="relative mb-8">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
          <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-stone-950 px-4 text-stone-500">Or register with</span></div>
        </div>

        <button
          onClick={handleGoogleSignUp}
          disabled={loading}
          className="w-full btn-outline flex items-center justify-center gap-3 text-xs tracking-widest font-bold"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="Google" />
          GOOGLE ACCOUNT
        </button>

        <div className="mt-8 text-center">
          <p className="text-stone-500 text-[10px] uppercase tracking-widest">
            Already have an account?{" "}
            <Link to="/login" className="text-gold hover:underline font-bold">
              Sign In
            </Link>
          </p>
        </div>

        <div className="mt-10 text-center text-[10px] uppercase tracking-widest text-stone-600 flex items-center justify-center gap-2">
          <ShieldCheck size={12} /> Secure Tier-1 Encryption
        </div>
      </motion.div>
    </div>
  );
};

export default SignUp;
