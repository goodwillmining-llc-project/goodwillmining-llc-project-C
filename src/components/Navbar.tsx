import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";
import { motion, AnimatePresence } from "motion/react";
import { Menu, X, User, LogOut, Shield, Wallet, LayoutDashboard } from "lucide-react";

const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
    { name: "Services", path: "/services" },
    { name: "Products", path: "/products" },
    { name: "Blog", path: "/blog" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <nav className={`fixed top-0 left-0 w-full z-40 transition-all duration-500 ${scrolled ? "bg-stone-950/90 backdrop-blur-md border-b border-white/5 py-4" : "bg-transparent py-8"}`}>
      <div className="container mx-auto px-6 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 gold-gradient flex items-center justify-center text-stone-950 font-serif text-xl font-bold rounded-sm group-hover:scale-110 transition-all">G</div>
          <div className="flex flex-col">
            <span className="text-xl font-serif tracking-tight text-white group-hover:text-gold transition-all">GOODWILL</span>
            <span className="text-[8px] uppercase tracking-[0.4em] text-stone-500 font-bold -mt-1 group-hover:text-stone-300 transition-all">MINING COMPANY</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-12">
          <div className="flex gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-[10px] uppercase tracking-[0.2em] font-bold transition-all hover:text-gold ${location.pathname === link.path ? "text-gold" : "text-stone-400"}`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="h-4 w-px bg-white/10" />

          <div className="flex items-center gap-6">
            {user ? (
              <div className="flex items-center gap-6">
                <Link to="/dashboard" className="flex items-center gap-3 group/nav">
                  {profile?.photoURL ? (
                    <img 
                      src={profile.photoURL} 
                      alt={profile.displayName} 
                      className="w-8 h-8 rounded-full object-cover border border-gold/30 group-hover/nav:border-gold transition-all"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gold/10 flex items-center justify-center text-gold group-hover/nav:bg-gold/20 transition-all">
                      <User size={14} />
                    </div>
                  )}
                  <span className="text-stone-400 group-hover/nav:text-gold transition-all text-[10px] uppercase tracking-widest font-bold">
                    DASHBOARD
                  </span>
                </Link>
                {profile?.role === "admin" && (
                  <Link to="/admin" className="text-gold hover:text-white transition-all flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold">
                    <Shield size={14} /> ADMIN
                  </Link>
                )}
                <button onClick={handleLogout} className="text-stone-500 hover:text-red-500 transition-all flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold">
                  <LogOut size={14} /> LOGOUT
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/login" className="text-stone-400 hover:text-gold transition-all text-[10px] tracking-widest font-bold uppercase">
                  SIGN IN
                </Link>
                <Link to="/signup" className="btn-gold text-[10px] tracking-widest font-bold uppercase px-6 py-2">
                  REGISTER
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Toggle */}
        <button onClick={() => setIsOpen(!isOpen)} className="lg:hidden text-white hover:text-gold transition-all">
          {isOpen ? <X size={32} /> : <Menu size={32} />}
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            className="fixed inset-0 z-50 bg-stone-950 flex flex-col p-12"
          >
            <div className="flex justify-between items-center mb-16">
              <Link to="/" onClick={() => setIsOpen(false)} className="flex items-center gap-2">
                <div className="w-10 h-10 gold-gradient flex items-center justify-center text-stone-950 font-serif text-xl font-bold rounded-sm">G</div>
                <div className="flex flex-col">
                  <span className="text-xl font-serif tracking-tight text-white">GOODWILL</span>
                  <span className="text-[8px] uppercase tracking-[0.4em] text-stone-500 font-bold -mt-1">MINING COMPANY</span>
                </div>
              </Link>
              <button onClick={() => setIsOpen(false)} className="text-white hover:text-gold transition-all"><X size={32} /></button>
            </div>

            <div className="flex flex-col gap-8 mb-16">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className="text-4xl font-serif italic text-white hover:text-gold transition-all"
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="mt-auto space-y-6">
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setIsOpen(false)} className="btn-gold w-full flex items-center justify-center gap-2">
                    <LayoutDashboard size={18} /> DASHBOARD
                  </Link>
                  <button onClick={handleLogout} className="btn-outline w-full flex items-center justify-center gap-2">
                    <LogOut size={18} /> LOGOUT
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setIsOpen(false)} className="btn-outline w-full flex items-center justify-center gap-2">
                    SIGN IN
                  </Link>
                  <Link to="/signup" onClick={() => setIsOpen(false)} className="btn-gold w-full flex items-center justify-center gap-2">
                    REGISTER
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
