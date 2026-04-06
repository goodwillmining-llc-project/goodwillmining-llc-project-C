import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "motion/react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Shield, TrendingUp, Wallet, User, FileCheck, ArrowRight, BarChart3, Globe, Edit2, X, Check, Bell, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../lib/utils";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

const Dashboard: React.FC = () => {
  const { profile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(profile?.displayName || "");
  const [newPhoto, setNewPhoto] = useState(profile?.photoURL || "");
  const [prefs, setPrefs] = useState({
    priceAlerts: profile?.notificationPreferences?.priceAlerts ?? true,
    transactionConfirmations: profile?.notificationPreferences?.transactionConfirmations ?? true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const diversificationData = [
    { name: "Gold", value: 45, color: "#D4AF37" },
    { name: "Lithium", value: 25, color: "#F1D382" },
    { name: "Copper", value: 20, color: "#A67C00" },
    { name: "Silver", value: 10, color: "#E5E5E5" },
  ];

  if (!profile) return null;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setMessage({ type: "error", text: "Display name is required." });
      return;
    }

    if (newName === profile.displayName && newPhoto === (profile.photoURL || "")) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      await updateDoc(doc(db, "users", profile.uid), {
        displayName: newName.trim(),
        photoURL: newPhoto.trim() || null,
        notificationPreferences: prefs,
      });
      setMessage({ type: "success", text: "Profile updated successfully." });
      setTimeout(() => {
        setIsEditing(false);
        setMessage(null);
      }, 1500);
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage({ type: "error", text: "Failed to update profile. Please try again." });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-6 py-12">
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-stone-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass w-full max-w-md p-8 relative"
            >
              <button 
                onClick={() => setIsEditing(false)}
                className="absolute top-4 right-4 text-stone-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              
              <h2 className="text-3xl italic mb-6">Edit Profile</h2>
              
              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Display Name</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                    placeholder="Enter your name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Profile Image URL</label>
                  <input
                    type="url"
                    value={newPhoto}
                    onChange={(e) => setNewPhoto(e.target.value)}
                    className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                    placeholder="https://example.com/photo.jpg"
                  />
                </div>

                <div className="space-y-6 pt-6 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <Bell size={14} className="text-gold" />
                    <h3 className="text-[10px] uppercase tracking-widest text-gold font-bold">Notification Preferences</h3>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-sm text-stone-400 group-hover:text-gold transition-colors">
                          <TrendingUp size={14} />
                        </div>
                        <div>
                          <p className="text-sm text-stone-200 font-medium">Price Alerts</p>
                          <p className="text-[9px] text-stone-500 font-light">Get notified when assets reach your target price.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPrefs(prev => ({ ...prev, priceAlerts: !prev.priceAlerts }))}
                        className={`w-10 h-5 rounded-full transition-all relative ${prefs.priceAlerts ? "bg-gold shadow-[0_0_10px_rgba(212,175,55,0.3)]" : "bg-stone-800"}`}
                      >
                        <motion.div 
                          animate={{ x: prefs.priceAlerts ? 22 : 2 }}
                          className="absolute top-1 w-3 h-3 bg-white rounded-full shadow-sm" 
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-sm text-stone-400 group-hover:text-gold transition-colors">
                          <Mail size={14} />
                        </div>
                        <div>
                          <p className="text-sm text-stone-200 font-medium">Transaction Confirmations</p>
                          <p className="text-[9px] text-stone-500 font-light">Receive email receipts for all account activity.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPrefs(prev => ({ ...prev, transactionConfirmations: !prev.transactionConfirmations }))}
                        className={`w-10 h-5 rounded-full transition-all relative ${prefs.transactionConfirmations ? "bg-gold shadow-[0_0_10px_rgba(212,175,55,0.3)]" : "bg-stone-800"}`}
                      >
                        <motion.div 
                          animate={{ x: prefs.transactionConfirmations ? 22 : 2 }}
                          className="absolute top-1 w-3 h-3 bg-white rounded-full shadow-sm" 
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {message && (
                  <div className={`text-xs p-3 flex items-center gap-2 ${message.type === "success" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}`}>
                    {message.type === "success" ? <Check size={14} /> : <X size={14} />}
                    {message.text}
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 border border-white/10 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 btn-gold py-3 text-[10px] uppercase tracking-widest font-bold disabled:opacity-50"
                  >
                    {isSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
        <div className="flex items-center gap-6">
          {profile.photoURL && (
            <img 
              src={profile.photoURL} 
              alt={profile.displayName} 
              className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-2 border-gold/30 shadow-2xl"
              referrerPolicy="no-referrer"
            />
          )}
          <div>
            <h1 className="text-4xl md:text-6xl mb-2 italic">Welcome, {profile.displayName}</h1>
            <p className="text-stone-500 text-sm font-light tracking-widest uppercase flex items-center gap-2">
              <Shield size={14} className="text-gold" /> Account Status: <span className="text-gold font-bold">{profile.kycStatus.toUpperCase()}</span>
            </p>
          </div>
        </div>
        <div className="flex gap-4">
          <Link to="/investor-portal" className="btn-gold flex items-center gap-2 text-xs">
            <Wallet size={16} /> INVEST NOW
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        {/* Balance Card */}
        <motion.div
          whileHover={{ y: -5 }}
          className="glass p-8 flex flex-col justify-between h-64"
        >
          <div className="flex justify-between items-start">
            <div className="p-3 bg-gold/10 rounded-full text-gold"><Wallet size={24} /></div>
            <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Total Capital</div>
          </div>
          <div>
            <div className="text-5xl font-serif text-white mb-2">{formatCurrency(profile.balance)}</div>
            <div className="text-xs text-green-500 flex items-center gap-1">
              <TrendingUp size={12} /> +12.4% ROI (Annualized)
            </div>
          </div>
        </motion.div>

        {/* KYC Status Card */}
        <motion.div
          whileHover={{ y: -5 }}
          className="glass p-8 flex flex-col justify-between h-64"
        >
          <div className="flex justify-between items-start">
            <div className="p-3 bg-gold/10 rounded-full text-gold"><FileCheck size={24} /></div>
            <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Verification</div>
          </div>
          <div>
            <h3 className="text-2xl mb-2">KYC Status</h3>
            <p className="text-stone-500 text-sm font-light mb-6">
              {profile.kycStatus === "approved" 
                ? "Your identity is verified. You have full access to all features." 
                : "Complete your verification to unlock higher investment limits."}
            </p>
            {profile.kycStatus !== "approved" && (
              <Link to="/kyc" className="text-gold flex items-center gap-2 text-xs font-bold uppercase tracking-widest hover:gap-4 transition-all">
                Complete KYC <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </motion.div>

        {/* Profile Card */}
        <motion.div
          whileHover={{ y: -5 }}
          className="glass p-8 flex flex-col justify-between h-64"
        >
          <div className="flex justify-between items-start">
            {profile.photoURL ? (
              <img 
                src={profile.photoURL} 
                alt={profile.displayName} 
                className="w-12 h-12 rounded-full object-cover border border-gold/30"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="p-3 bg-gold/10 rounded-full text-gold"><User size={24} /></div>
            )}
            <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Investor Profile</div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="text-xl truncate mr-2">{profile.displayName}</div>
              <button 
                onClick={() => {
                  setNewName(profile.displayName);
                  setNewPhoto(profile.photoURL || "");
                  setPrefs({
                    priceAlerts: profile.notificationPreferences?.priceAlerts ?? true,
                    transactionConfirmations: profile.notificationPreferences?.transactionConfirmations ?? true,
                  });
                  setIsEditing(true);
                }}
                className="text-stone-500 hover:text-gold transition-colors"
                title="Edit Profile"
              >
                <Edit2 size={16} />
              </button>
            </div>
            <div className="text-xs text-stone-500 font-light mb-1 truncate">{profile.email}</div>
            <div className="text-xs text-stone-500 font-light mb-6">Referral Code: <span className="text-gold font-bold">{profile.referralCode}</span></div>
            <Link to="/investor-portal" className="text-gold flex items-center gap-2 text-xs font-bold uppercase tracking-widest hover:gap-4 transition-all">
              Security Settings <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Diversification Chart */}
        <div className="glass p-8">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-2xl italic">Portfolio Diversification</h3>
            <BarChart3 size={20} className="text-gold/50" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={diversificationData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {diversificationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: "#1A1A1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "4px" }}
                  itemStyle={{ color: "#D4AF37" }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Investor Protection */}
        <div className="glass p-8 flex flex-col justify-center">
          <div className="flex items-center gap-4 mb-8">
            <Shield size={40} className="text-gold" />
            <h3 className="text-3xl italic">Investor Protection</h3>
          </div>
          <div className="space-y-6">
            {[
              { title: "Tier-1 Asset Backed", desc: "All investments are backed by physical mineral reserves and Tier-1 banking guarantees." },
              { title: "Global Compliance", desc: "Operating under strict AML/KYC regulations across all active jurisdictions." },
              { title: "Real-Time Transparency", desc: "Access live operational data and quarterly independent audit reports." },
            ].map((item, i) => (
              <div key={i} className="flex gap-4">
                <div className="w-1 h-12 bg-gold/30 shrink-0" />
                <div>
                  <div className="text-sm font-bold uppercase tracking-widest text-white mb-1">{item.title}</div>
                  <div className="text-xs text-stone-500 font-light leading-relaxed">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Global Stewardship */}
      <div className="glass p-12 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gold/20" />
        <Globe size={60} className="text-gold/10 mx-auto mb-6" />
        <h2 className="text-3xl mb-4 italic">Responsible Extraction</h2>
        <p className="text-stone-500 text-sm max-w-2xl mx-auto mb-8 font-light leading-relaxed">
          Goodwill Mining is committed to ethical sourcing and sustainable practices. Your capital supports the development of eco-friendly extraction technologies and community restoration projects.
        </p>
        <Link to="/about" className="btn-outline text-xs tracking-widest font-bold">VIEW ESG REPORT</Link>
      </div>
    </div>
  );
};

export default Dashboard;
