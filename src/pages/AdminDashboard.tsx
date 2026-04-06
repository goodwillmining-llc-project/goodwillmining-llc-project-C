import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, query, onSnapshot, doc, updateDoc, getDoc, increment, serverTimestamp, addDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { Shield, Users, User, FileCheck, ArrowUpRight, ArrowDownLeft, CheckCircle, XCircle, AlertCircle, BarChart3, Mail, TrendingUp, Wallet, Plus, Minus, X } from "lucide-react";
import { formatCurrency, formatDate } from "../lib/utils";

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalInvestors: 0,
    totalBalance: 0,
    pendingKYC: 0,
    totalAdmins: 0,
  });
  const [kycRequests, setKycRequests] = useState<any[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<"kyc" | "withdrawals" | "inquiries" | "users">("kyc");
  const [loading, setLoading] = useState<{ [key: string]: boolean }>({});
  const [adjustAmount, setAdjustAmount] = useState<{ [key: string]: string }>({});
  const [adjustReason, setAdjustReason] = useState<{ [key: string]: string }>({});
  const [confirming, setConfirming] = useState<{ [key: string]: { amount: number, type: 'add' | 'subtract', reason: string } | null }>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    // Stats & Listeners
    const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any }));
      setUsers(allUsers);
      setStats(prev => ({
        ...prev,
        totalInvestors: allUsers.length,
        totalBalance: allUsers.reduce((acc, user) => acc + (user.balance || 0), 0),
        pendingKYC: allUsers.filter(user => user.kycStatus === "pending").length,
        totalAdmins: allUsers.filter(user => user.role === "admin").length,
      }));
    });

    const unsubKYC = onSnapshot(query(collection(db, "kyc")), (snapshot) => {
      setKycRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any })).filter(r => r.status === "pending"));
    });

    const unsubWithdrawals = onSnapshot(query(collection(db, "investments")), (snapshot) => {
      const all = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setWithdrawalRequests(all.filter((r: any) => r.type === "WITHDRAWAL" && r.status === "pending"));
      setStats(prev => ({ ...prev, pendingWithdrawals: all.filter((r: any) => r.type === "WITHDRAWAL" && r.status === "pending").length }));
    });

    const unsubInquiries = onSnapshot(collection(db, "inquiries"), (snapshot) => {
      setInquiries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a: any, b: any) => b.timestamp?.seconds - a.timestamp?.seconds));
    });

    return () => {
      unsubUsers();
      unsubKYC();
      unsubWithdrawals();
      unsubInquiries();
    };
  }, []);

  const handleKYC = async (userId: string, status: "approved" | "rejected") => {
    setLoading(prev => ({ ...prev, [`kyc-${userId}`]: true }));
    try {
      await updateDoc(doc(db, "kyc", userId), { status });
      await updateDoc(doc(db, "users", userId), { kycStatus: status });
    } catch (err) {
      console.error("Error updating KYC:", err);
    } finally {
      setLoading(prev => ({ ...prev, [`kyc-${userId}`]: false }));
    }
  };

  const handleWithdrawal = async (txId: string, userId: string, amount: number, status: "completed" | "rejected") => {
    setLoading(prev => ({ ...prev, [`tx-${txId}`]: true }));
    try {
      if (status === "completed") {
        const userRef = doc(db, "users", userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists() && userSnap.data().balance >= amount) {
          await updateDoc(userRef, { balance: increment(-amount) });
          await updateDoc(doc(db, "investments", txId), { status: "completed" });
        } else {
          alert("Insufficient user balance for this withdrawal.");
          return;
        }
      } else {
        await updateDoc(doc(db, "investments", txId), { status: "rejected" });
      }
    } catch (err) {
      console.error("Error updating withdrawal:", err);
    } finally {
      setLoading(prev => ({ ...prev, [`tx-${txId}`]: false }));
    }
  };

  const handleRoleChange = async (userId: string, newRole: "user" | "admin") => {
    setLoading(prev => ({ ...prev, [`role-${userId}`]: true }));
    try {
      await updateDoc(doc(db, "users", userId), { role: newRole });
    } catch (err) {
      console.error("Error updating role:", err);
    } finally {
      setLoading(prev => ({ ...prev, [`role-${userId}`]: false }));
    }
  };

  const handleBalanceAdjust = async (userId: string) => {
    const confirmData = confirming[userId];
    if (!confirmData) return;

    setLoading(prev => ({ ...prev, [`balance-${userId}`]: true }));
    setMessage(null);
    try {
      const finalAmount = confirmData.type === 'add' ? confirmData.amount : -confirmData.amount;
      
      // Update user balance
      await updateDoc(doc(db, "users", userId), { 
        balance: increment(finalAmount),
        lastBalanceAdjustment: serverTimestamp(),
        lastAdjustmentAmount: finalAmount
      });

      // Create transaction record for audit trail
      const user = users.find(u => u.id === userId);
      await addDoc(collection(db, "investments"), {
        uid: userId,
        userEmail: user?.email || "unknown",
        userName: user?.displayName || "Admin Adjustment",
        amount: Math.abs(finalAmount),
        direction: finalAmount > 0 ? "in" : "out",
        type: "ADJUSTMENT",
        status: "completed",
        timestamp: serverTimestamp(),
        note: confirmData.reason || `Admin balance adjustment: ${confirmData.type === 'add' ? '+' : '-'}${formatCurrency(confirmData.amount)}`
      });

      setMessage({ type: "success", text: `Successfully ${confirmData.type === 'add' ? 'added' : 'subtracted'} ${formatCurrency(confirmData.amount)} ${confirmData.type === 'add' ? 'to' : 'from'} user's balance.` });
      setConfirming(prev => ({ ...prev, [userId]: null }));
      setAdjustAmount(prev => ({ ...prev, [userId]: "" }));
      setAdjustReason(prev => ({ ...prev, [userId]: "" }));
      
      setTimeout(() => setMessage(null), 5000);
    } catch (err: any) {
      console.error("Error adjusting balance:", err);
      setMessage({ type: "error", text: `Failed to adjust balance: ${err.message}` });
    } finally {
      setLoading(prev => ({ ...prev, [`balance-${userId}`]: false }));
    }
  };

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="flex items-center gap-4 mb-12">
        <Shield size={40} className="text-gold" />
        <div>
          <h1 className="text-4xl md:text-6xl italic">Admin Command</h1>
          <p className="text-stone-500 text-xs tracking-widest uppercase font-bold">Global System Management</p>
        </div>
      </div>

      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`mb-8 p-4 flex items-center gap-3 border ${
              message.type === "success" ? "bg-green-500/10 border-green-500/20 text-green-500" : "bg-red-500/10 border-red-500/20 text-red-500"
            }`}
          >
            {message.type === "success" ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span className="text-xs font-bold uppercase tracking-widest">{message.text}</span>
            <button onClick={() => setMessage(null)} className="ml-auto text-stone-500 hover:text-white">
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
        {[
          { label: "Total Investors", value: stats.totalInvestors, icon: Users, color: "text-blue-500" },
          { label: "Total Capital", value: formatCurrency(stats.totalBalance), icon: Wallet, color: "text-gold" },
          { label: "Pending KYC", value: stats.pendingKYC, icon: FileCheck, color: "text-orange-500" },
          { label: "System Admins", value: stats.totalAdmins, icon: Shield, color: "text-purple-500" },
        ].map((stat, i) => (
          <div key={i} className="glass p-8">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 bg-white/5 rounded-full ${stat.color}`}><stat.icon size={20} /></div>
              <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">{stat.label}</div>
            </div>
            <div className="text-3xl font-serif text-white">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Management Tabs */}
      <div className="glass p-10">
        <div className="flex gap-8 mb-12 border-b border-white/5">
          {[
            { id: "kyc", label: "KYC Requests", count: kycRequests.length },
            { id: "withdrawals", label: "Withdrawals", count: withdrawalRequests.length },
            { id: "inquiries", label: "Inquiries", count: inquiries.length },
            { id: "users", label: "User Management", count: users.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all relative ${activeTab === tab.id ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className="absolute -top-2 -right-4 bg-gold text-stone-950 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="min-h-[400px]">
          {activeTab === "kyc" && (
            <div className="space-y-6">
              {kycRequests.map((req) => (
                <div key={req.id} className="p-6 bg-stone-900/50 border border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                  <div className="flex items-center gap-6">
                    <div className="w-12 h-12 bg-gold/10 rounded-full flex items-center justify-center text-gold"><User size={24} /></div>
                    <div>
                      <div className="text-sm font-bold text-white uppercase tracking-widest">User ID: {req.uid}</div>
                      <div className="text-[10px] text-stone-500">Submitted: {formatDate(req.submittedAt?.toDate() || new Date())}</div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleKYC(req.uid, "approved")}
                      disabled={loading[`kyc-${req.uid}`]}
                      className="btn-gold px-6 py-2 text-[10px] tracking-widest font-bold uppercase"
                    >
                      APPROVE
                    </button>
                    <button 
                      onClick={() => handleKYC(req.uid, "rejected")}
                      disabled={loading[`kyc-${req.uid}`]}
                      className="btn-outline px-6 py-2 text-[10px] tracking-widest font-bold uppercase"
                    >
                      REJECT
                    </button>
                  </div>
                </div>
              ))}
              {kycRequests.length === 0 && <div className="text-center py-24 text-stone-500 text-sm italic">No pending KYC requests.</div>}
            </div>
          )}

          {activeTab === "withdrawals" && (
            <div className="space-y-6">
              {withdrawalRequests.map((req) => (
                <div key={req.id} className="p-6 bg-stone-900/50 border border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                  <div className="flex items-center gap-6">
                    <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center text-red-500"><ArrowDownLeft size={24} /></div>
                    <div>
                      <div className="text-sm font-bold text-white uppercase tracking-widest">{req.userName} ({req.userEmail})</div>
                      <div className="text-xl font-serif text-gold">{formatCurrency(req.amount)}</div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleWithdrawal(req.id, req.uid, req.amount, "completed")}
                      disabled={loading[`tx-${req.id}`]}
                      className="btn-gold px-6 py-2 text-[10px] tracking-widest font-bold uppercase"
                    >
                      APPROVE
                    </button>
                    <button 
                      onClick={() => handleWithdrawal(req.id, req.uid, req.amount, "rejected")}
                      disabled={loading[`tx-${req.id}`]}
                      className="btn-outline px-6 py-2 text-[10px] tracking-widest font-bold uppercase"
                    >
                      REJECT
                    </button>
                  </div>
                </div>
              ))}
              {withdrawalRequests.length === 0 && <div className="text-center py-24 text-stone-500 text-sm italic">No pending withdrawal requests.</div>}
            </div>
          )}

          {activeTab === "inquiries" && (
            <div className="space-y-6">
              {inquiries.map((inq) => (
                <div key={inq.id} className="p-6 bg-stone-900/50 border border-white/5">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-gold/10 rounded-full text-gold"><Mail size={16} /></div>
                      <div>
                        <div className="text-sm font-bold text-white uppercase tracking-widest">{inq.name}</div>
                        <div className="text-[10px] text-stone-500">{inq.email}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-stone-500">{formatDate(inq.timestamp?.toDate() || new Date())}</div>
                  </div>
                  <div className="text-xs text-stone-400 font-light leading-relaxed border-t border-white/5 pt-4">
                    <span className="text-gold font-bold uppercase tracking-widest mr-2">Message:</span>
                    {inq.message}
                  </div>
                </div>
              ))}
              {inquiries.length === 0 && <div className="text-center py-24 text-stone-500 text-sm italic">No inquiries found.</div>}
            </div>
          )}

          {activeTab === "users" && (
            <div className="space-y-6">
              <div className="mb-8">
                <div className="relative">
                  <input 
                    type="text"
                    placeholder="Search users by email or name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-stone-900 border border-white/10 p-4 pl-12 text-white focus:border-gold outline-none transition-all"
                  />
                  <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" size={20} />
                </div>
              </div>

              {users.filter(u => 
                u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                u.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
              ).map((u) => (
                <div key={u.id} className="p-6 bg-stone-900/50 border border-white/5 flex flex-col lg:flex-row justify-between items-center gap-6 group hover:border-gold/30 transition-all">
                  <div className="flex items-center gap-6 cursor-pointer" onClick={() => setSelectedUser(u)}>
                    <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center text-stone-400 group-hover:text-gold transition-colors">
                      {u.photoURL ? <img src={u.photoURL} className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" /> : <User size={24} />}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white uppercase tracking-widest group-hover:text-gold transition-colors">{u.displayName || "No Name"}</div>
                      <div className="text-[10px] text-stone-500">{u.email}</div>
                      <div className="mt-1 flex gap-2">
                        <span className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase tracking-widest ${u.role === 'admin' ? 'bg-gold text-stone-950' : 'bg-white/10 text-stone-400'}`}>
                          {u.role}
                        </span>
                        <span className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase tracking-widest ${u.kycStatus === 'approved' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                          KYC: {u.kycStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-4 justify-center lg:justify-end items-center">
                    <div className="flex flex-col gap-2 min-w-[320px]">
                      <div className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">Direct Balance Adjustment</div>
                      <div className="flex flex-col gap-2 bg-white/5 p-3 rounded-sm border border-white/5">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col">
                            <span className="text-[8px] uppercase tracking-widest text-stone-600 font-bold">Current</span>
                            <span className="text-gold font-serif text-sm">{formatCurrency(u.balance || 0)}</span>
                          </div>
                          <div className="h-8 w-px bg-white/10 mx-2" />
                          <div className="flex-1">
                            <input 
                              type="number"
                              placeholder="Amount"
                              value={adjustAmount[u.id] || ""}
                              onChange={(e) => setAdjustAmount(prev => ({ ...prev, [u.id]: e.target.value }))}
                              className="w-full bg-stone-950 border border-white/10 p-2 text-xs text-white outline-none focus:border-gold transition-all"
                            />
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <input 
                              type="text"
                              placeholder="Reason for adjustment (optional)"
                              value={adjustReason[u.id] || ""}
                              onChange={(e) => setAdjustReason(prev => ({ ...prev, [u.id]: e.target.value }))}
                              className="w-full bg-stone-950 border border-white/10 p-2 text-[10px] text-stone-400 outline-none focus:border-gold transition-all"
                            />
                          </div>
                          <div className="flex gap-1">
                            <button 
                              onClick={() => {
                                const val = parseFloat(adjustAmount[u.id]);
                                if (val > 0) setConfirming(prev => ({ ...prev, [u.id]: { amount: val, type: 'add', reason: adjustReason[u.id] || "" } }));
                              }}
                              disabled={loading[`balance-${u.id}`] || !adjustAmount[u.id]}
                              className="p-2 bg-green-500/10 hover:bg-green-500/20 text-green-500 rounded transition-all disabled:opacity-50"
                              title="Add to Balance"
                            >
                              <Plus size={14} />
                            </button>
                            <button 
                              onClick={() => {
                                const val = parseFloat(adjustAmount[u.id]);
                                if (val > 0) setConfirming(prev => ({ ...prev, [u.id]: { amount: val, type: 'subtract', reason: adjustReason[u.id] || "" } }));
                              }}
                              disabled={loading[`balance-${u.id}`] || !adjustAmount[u.id]}
                              className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded transition-all disabled:opacity-50"
                              title="Subtract from Balance"
                            >
                              <Minus size={14} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {confirming[u.id] && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/90 backdrop-blur-md p-6"
                          >
                            <motion.div 
                              initial={{ scale: 0.9, y: 20 }}
                              animate={{ scale: 1, y: 0 }}
                              className="glass w-full max-w-md p-10 text-center border-gold/20"
                            >
                              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${confirming[u.id]?.type === 'add' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                {confirming[u.id]?.type === 'add' ? <Plus size={32} /> : <Minus size={32} />}
                              </div>
                              
                              <h3 className="text-3xl italic mb-4">Confirm Adjustment</h3>
                              
                              <div className="space-y-4 mb-8 text-left bg-white/5 p-6 border border-white/10">
                                <div className="flex justify-between items-center py-2 border-b border-white/5">
                                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">User</span>
                                  <span className="text-xs font-bold text-white uppercase tracking-widest">{u.displayName}</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-white/5">
                                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Action</span>
                                  <span className={`text-xs font-bold uppercase tracking-widest ${confirming[u.id]?.type === 'add' ? 'text-green-500' : 'text-red-500'}`}>
                                    {confirming[u.id]?.type === 'add' ? 'ADD TO BALANCE' : 'SUBTRACT FROM BALANCE'}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-white/5">
                                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Amount</span>
                                  <span className="text-xl font-serif text-gold">{formatCurrency(confirming[u.id]?.amount || 0)}</span>
                                </div>
                                {confirming[u.id]?.reason && (
                                  <div className="py-2">
                                    <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold block mb-1">Reason</span>
                                    <span className="text-[10px] text-stone-400 italic leading-relaxed">{confirming[u.id]?.reason}</span>
                                  </div>
                                )}
                              </div>

                              <div className="flex gap-4">
                                <button 
                                  onClick={() => setConfirming(prev => ({ ...prev, [u.id]: null }))}
                                  className="flex-1 btn-outline py-4 text-xs font-bold uppercase tracking-widest"
                                >
                                  Cancel
                                </button>
                                <button 
                                  onClick={() => handleBalanceAdjust(u.id)}
                                  disabled={loading[`balance-${u.id}`]}
                                  className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest transition-all ${
                                    confirming[u.id]?.type === 'add' 
                                      ? 'bg-green-600 text-white hover:bg-green-500' 
                                      : 'bg-red-600 text-white hover:bg-red-500'
                                  }`}
                                >
                                  {loading[`balance-${u.id}`] ? "PROCESSING..." : "CONFIRM"}
                                </button>
                              </div>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    
                    <button 
                      onClick={() => handleRoleChange(u.id, u.role === "admin" ? "user" : "admin")}
                      disabled={loading[`role-${u.id}`]}
                      className="btn-outline px-4 py-2 text-[10px] tracking-widest font-bold uppercase"
                    >
                      {u.role === "admin" ? "DEMOTE" : "PROMOTE TO ADMIN"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedUser && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/90 backdrop-blur-md p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="glass w-full max-w-2xl p-10 border-gold/20 relative"
            >
              <button 
                onClick={() => setSelectedUser(null)}
                className="absolute top-6 right-6 text-stone-500 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>

              <div className="flex items-center gap-8 mb-10">
                <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center text-stone-400 border-2 border-gold/20">
                  {selectedUser.photoURL ? <img src={selectedUser.photoURL} className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" /> : <User size={48} />}
                </div>
                <div>
                  <h2 className="text-3xl italic text-white mb-1">{selectedUser.displayName || "No Name"}</h2>
                  <p className="text-stone-500 text-sm tracking-widest uppercase font-bold">{selectedUser.email}</p>
                  <div className="mt-3 flex gap-3">
                    <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-widest ${selectedUser.role === 'admin' ? 'bg-gold text-stone-950' : 'bg-white/10 text-stone-400'}`}>
                      {selectedUser.role}
                    </span>
                    <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-widest ${selectedUser.kycStatus === 'approved' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                      KYC: {selectedUser.kycStatus}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                <div className="space-y-6">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold block mb-2">Financial Standing</span>
                    <div className="bg-white/5 p-4 border border-white/10">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-stone-400">Current Balance</span>
                        <span className="text-lg font-serif text-gold">{formatCurrency(selectedUser.balance || 0)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-stone-400">Referral Code</span>
                        <span className="text-xs font-bold text-white tracking-widest">{selectedUser.referralCode || "N/A"}</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold block mb-2">Security & Access</span>
                    <div className="bg-white/5 p-4 border border-white/10">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-stone-400">2FA Enabled</span>
                        <span className={`text-xs font-bold ${selectedUser.twoFactorEnabled ? 'text-green-500' : 'text-stone-500'}`}>{selectedUser.twoFactorEnabled ? 'YES' : 'NO'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-stone-400">Last Login</span>
                        <span className="text-xs text-white">{selectedUser.lastLoginAt ? formatDate(selectedUser.lastLoginAt.toDate()) : "Never"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold block mb-2">System Information</span>
                    <div className="bg-white/5 p-4 border border-white/10">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-stone-400">Account Created</span>
                        <span className="text-xs text-white">{selectedUser.createdAt ? formatDate(selectedUser.createdAt.toDate()) : "Unknown"}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-stone-400">User ID</span>
                        <span className="text-[8px] text-stone-500 font-mono">{selectedUser.id}</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold block mb-2">Privacy & Credentials</span>
                    <div className="bg-red-500/5 p-4 border border-red-500/10">
                      <div className="flex items-start gap-3">
                        <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
                        <div>
                          <span className="text-[10px] uppercase tracking-widest text-red-500 font-bold block mb-1">Password Security</span>
                          <p className="text-[10px] text-stone-500 leading-relaxed italic">
                            For security reasons, passwords are encrypted and never stored in plain text. They are not accessible to administrators.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button 
                  onClick={() => setSelectedUser(null)}
                  className="btn-gold px-12 py-4 text-xs font-bold uppercase tracking-widest"
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;
