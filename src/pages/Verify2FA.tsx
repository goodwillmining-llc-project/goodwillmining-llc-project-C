import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ShieldCheck, AlertCircle, ArrowRight } from "lucide-react";

const Verify2FA: React.FC = () => {
  const { profile, set2FAVerified } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (code === profile?.twoFactorSecret) {
      set2FAVerified(true);
      navigate(profile?.role === "admin" ? "/admin" : "/dashboard");
    } else {
      setError("Invalid verification code. Please try again.");
    }
  };

  if (!profile) return null;

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-24">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass w-full max-w-md p-10 text-center"
      >
        <div className="p-4 bg-gold/10 rounded-full text-gold w-20 h-20 flex items-center justify-center mx-auto mb-8">
          <ShieldCheck size={40} />
        </div>
        
        <h1 className="text-4xl mb-4 italic">Security Verification</h1>
        <p className="text-stone-500 text-sm font-light leading-relaxed mb-10">
          Two-factor authentication is enabled for your account. Please enter the 6-digit verification code provided in your security settings.
        </p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 mb-8 text-sm flex items-center gap-3">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-8">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Verification Code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full bg-stone-900 border border-white/10 p-6 text-center text-3xl font-serif text-gold tracking-[0.5em] focus:border-gold outline-none transition-all"
              placeholder="000000"
              maxLength={6}
              required
            />
          </div>
          <button
            type="submit"
            className="w-full btn-gold py-4 text-xs tracking-widest font-bold uppercase flex items-center justify-center gap-2"
          >
            VERIFY ACCOUNT <ArrowRight size={16} />
          </button>
        </form>

        <p className="mt-10 text-[10px] uppercase tracking-widest text-stone-600 font-bold">
          Prototype Note: The code is displayed in your Security Settings.
        </p>
      </motion.div>
    </div>
  );
};

export default Verify2FA;
