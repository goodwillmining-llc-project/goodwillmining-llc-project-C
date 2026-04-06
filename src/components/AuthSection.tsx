import React, { useState, useEffect } from "react";
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { LogIn, Mail, Lock, ShieldCheck, User, Phone, ArrowRight, CheckCircle2, Globe, BarChart3, Leaf } from "lucide-react";

declare global {
  interface Window {
    recaptchaVerifier: any;
  }
}

const AuthSection: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const initRecaptcha = () => {
      try {
        if (window.recaptchaVerifier) {
          window.recaptchaVerifier.clear();
        }
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'callback': () => {}
        });
      } catch (err) {
        console.error("Recaptcha init error:", err);
      }
    };

    initRecaptcha();

    return () => {
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    };
  }, []);

  const handleProfileCreation = async (user: any, customUsername?: string) => {
    const userDoc = await getDoc(doc(db, "users", user.uid));
    const isAdminEmail = user.email === "carlosmarcogps@goodwillminingllccompanyhotmail.org";

    if (!userDoc.exists()) {
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: user.email || "",
        phoneNumber: user.phoneNumber || "",
        displayName: customUsername || user.displayName || (isAdminEmail ? "System Administrator" : "Investor"),
        role: isAdminEmail ? "admin" : "user",
        balance: 0,
        referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
        twoFactorEnabled: false,
        kycStatus: isAdminEmail ? "approved" : "none",
        createdAt: serverTimestamp(),
      });
    } else if (isAdminEmail && userDoc.data()?.role !== "admin") {
      await setDoc(doc(db, "users", user.uid), { role: "admin" }, { merge: true });
    }
    
    const profile = (await getDoc(doc(db, "users", user.uid))).data();
    if (profile?.twoFactorEnabled) {
      navigate("/verify-2fa");
    } else {
      navigate(profile?.role === "admin" ? "/admin" : "/dashboard");
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await handleProfileCreation(result.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (isLogin) {
        const result = await signInWithEmailAndPassword(auth, email, password);
        await handleProfileCreation(result.user);
      } else {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName: username });
        await handleProfileCreation(result.user, username);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const appVerifier = window.recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(result);
      setShowOtpInput(true);
    } catch (err: any) {
      setError(err.message);
      // Reset recaptcha if it fails
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setLoading(true);
    setError("");
    try {
      const result = await confirmationResult.confirm(verificationCode);
      await handleProfileCreation(result.user);
    } catch (err: any) {
      setError("Invalid verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="auth-section" className="py-32 bg-stone-950 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-1/4 w-[50%] h-[50%] bg-gold/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-1/4 -right-1/4 w-[50%] h-[50%] bg-gold/5 blur-[120px] rounded-full" />
      </div>

      <div id="recaptcha-container"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-24 items-center">
          <div className="order-2 lg:order-1">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="inline-block px-4 py-1 border border-gold/30 rounded-full mb-8">
                <span className="text-[10px] tracking-[0.4em] text-gold font-bold uppercase">Institutional Access</span>
              </div>
              <h2 className="text-5xl md:text-7xl mb-8 italic leading-tight">
                Secure Your <br />
                <span className="gold-text">Strategic Future</span>
              </h2>
              <p className="text-stone-400 text-lg font-light leading-relaxed mb-12 max-w-md">
                Join our global network of strategic investors. Access tier-1 mineral assets and institutional-grade logistics infrastructure through our secure portal.
              </p>
              
              <div className="grid sm:grid-cols-2 gap-8">
                {[
                  { title: "Asset Security", desc: "Tier-1 backed reserves", icon: ShieldCheck },
                  { title: "Global Reach", desc: "12+ countries active", icon: Globe },
                  { title: "Real-time Data", desc: "Live portfolio tracking", icon: BarChart3 },
                  { title: "ESG Standards", desc: "Sustainable extraction", icon: Leaf }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <item.icon className="text-gold shrink-0" size={20} />
                    <div>
                      <div className="text-xs tracking-widest uppercase font-bold text-white mb-1">{item.title}</div>
                      <div className="text-[10px] text-stone-500 uppercase tracking-widest">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <div className="glass p-8 md:p-12 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 gold-gradient opacity-5 blur-3xl -mr-16 -mt-16" />
              
              <div className="flex gap-10 mb-12 border-b border-white/5">
                <button 
                  onClick={() => { setIsLogin(true); setError(""); setShowOtpInput(false); }}
                  className={`pb-4 text-[10px] tracking-[0.4em] font-bold transition-all ${isLogin ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-stone-300"}`}
                >
                  SIGN IN
                </button>
                <button 
                  onClick={() => { setIsLogin(false); setError(""); setShowOtpInput(false); }}
                  className={`pb-4 text-[10px] tracking-[0.4em] font-bold transition-all ${!isLogin ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-stone-300"}`}
                >
                  REGISTER
                </button>
              </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 mb-8 text-xs tracking-widest uppercase text-center">
                {error}
              </div>
            )}

            <AnimatePresence mode="wait">
              {!showOtpInput ? (
                <motion.div
                  key="main-auth"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                >
                  <form onSubmit={handleEmailAuth} className="space-y-6">
                    {!isLogin && (
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold flex items-center gap-2">
                          <User size={12} /> Username
                        </label>
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                          placeholder="EliteInvestor_01"
                          required={!isLogin}
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold flex items-center gap-2">
                        <Mail size={12} /> Email Address
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                        placeholder="investor@strategic.com"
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
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full btn-gold flex items-center justify-center gap-2"
                    >
                      {loading ? "PROCESSING..." : <>{isLogin ? <LogIn size={18} /> : <User size={18} />} {isLogin ? "SIGN IN" : "REGISTER"}</>}
                    </button>
                  </form>

                  <div className="relative my-10">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
                    <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-stone-950 px-4 text-stone-500">Secure Alternatives</span></div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={handleGoogleLogin}
                      disabled={loading}
                      className="btn-outline flex items-center justify-center gap-3 text-[10px] tracking-widest font-bold py-4"
                    >
                      <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="Google" />
                      GOOGLE
                    </button>
                    <button
                      onClick={() => setShowOtpInput(false)} // This is just to show the phone form if we were to split it, but let's just add it below
                      className="hidden"
                    >
                      PHONE
                    </button>
                    
                    {/* Phone Auth Trigger */}
                    <div className="sm:col-span-2">
                      <form onSubmit={handlePhoneSignIn} className="flex gap-2">
                        <div className="relative flex-1">
                          <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />
                          <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            className="w-full bg-stone-900 border border-white/10 p-4 pl-12 text-white focus:border-gold outline-none transition-all text-sm"
                            placeholder="+1 234 567 8900"
                            required
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn-outline px-6 text-[10px] tracking-widest font-bold"
                        >
                          {loading ? "..." : "SEND SMS"}
                        </button>
                      </form>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="otp-auth"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-8">
                    <h3 className="text-xl italic mb-2">Verify Phone</h3>
                    <p className="text-stone-500 text-xs tracking-widest uppercase">Enter the 6-digit code sent to {phoneNumber}</p>
                  </div>
                  <form onSubmit={handleVerifyOtp} className="space-y-6">
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="w-full bg-stone-900 border border-white/10 p-6 text-center text-3xl tracking-[0.5em] text-gold focus:border-gold outline-none transition-all font-serif"
                      placeholder="000000"
                      maxLength={6}
                      required
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full btn-gold flex items-center justify-center gap-2"
                    >
                      {loading ? "VERIFYING..." : <><ShieldCheck size={18} /> VERIFY & CONTINUE</>}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowOtpInput(false)}
                      className="w-full text-stone-500 text-[10px] tracking-widest font-bold hover:text-white transition-all"
                    >
                      BACK TO OPTIONS
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-12 pt-8 border-t border-white/5 text-center">
              <p className="text-stone-600 text-[9px] uppercase tracking-[0.3em] flex items-center justify-center gap-3">
                <ShieldCheck size={14} className="text-gold/50" /> 
                End-to-End Encryption • Multi-Factor Authentication • Tier-1 Security
              </p>
            </div>
          </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AuthSection;
