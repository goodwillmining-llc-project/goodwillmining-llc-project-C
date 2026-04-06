import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, increment, deleteDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";
import { Wallet, ArrowUpRight, ArrowDownLeft, Shield, Share2, FileText, CheckCircle, AlertCircle, X, TrendingUp, TrendingDown, Package, Bell, BellRing, History, Copy, QrCode, CreditCard, Target, Plus, Trash2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { formatCurrency, formatDate } from "../lib/utils";
import { usePrices } from "../lib/usePrices";
import { Link } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";

import { GoogleGenAI } from "@google/genai";

const stripePromise = (import.meta as any).env.VITE_STRIPE_PUBLISHABLE_KEY 
  ? loadStripe((import.meta as any).env.VITE_STRIPE_PUBLISHABLE_KEY) 
  : null;

const ai = new GoogleGenAI({ apiKey: (import.meta as any).env.VITE_GEMINI_API_KEY || "" });

const InvestorPortal: React.FC = () => {
  const { user, profile } = useAuth();
  const prices = usePrices();
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw" | "invest" | "sell" | "security" | "goals" | "ai">("deposit");
  const [withdrawType, setWithdrawType] = useState<"balance" | "asset">("balance");
  const [selectedAsset, setSelectedAsset] = useState<string>("gold");
  const [selectedChartAsset, setSelectedChartAsset] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [quantity, setQuantity] = useState("");
  const [transactions, setTransactions] = useState<any[]>([]);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [goals, setGoals] = useState<any[]>([]);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [priceAlerts, setPriceAlerts] = useState<any[]>([]);
  const [alertPrice, setAlertPrice] = useState("");
  const [alertAsset, setAlertAsset] = useState("gold");
  const [alertCondition, setAlertCondition] = useState<"above" | "below">("above");
  const [alertAction, setAlertAction] = useState<"notify" | "email">("notify");
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [investmentSuccessData, setInvestmentSuccessData] = useState<any | null>(null);
  const [txFilter, setTxFilter] = useState<"ALL" | "DEPOSIT" | "WITHDRAWAL" | "INVESTMENT" | "SELL" | "ADJUSTMENT">("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [kycData, setKycData] = useState<any>(null);
  const [isNotifying, setIsNotifying] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  
  // AI Advisor State
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const handleAiConsult = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiResponse("");
    try {
      const model = "gemini-3-flash-preview";
      const systemInstruction = `You are the Goodwill Mining Strategic Investment Advisor. 
      You provide insights on mineral resources (Gold, Silver, Lithium, Copper, Platinum).
      The user's current portfolio value is ${formatCurrency(totalPortfolioValue)}.
      Their available balance is ${formatCurrency(profile.balance)}.
      Their holdings include: ${holdings.map(h => `${h.quantity} ${h.assetType}`).join(", ")}.
      Current market prices: ${JSON.stringify(prices)}.
      Provide professional, strategic, and concise advice.`;

      const response = await ai.models.generateContent({
        model,
        contents: aiPrompt,
        config: { systemInstruction }
      });

      setAiResponse(response.text || "I'm sorry, I couldn't generate a response at this time.");
    } catch (err: any) {
      console.error("AI Error:", err);
      setAiResponse("The AI Advisor is currently unavailable. Please ensure your GEMINI_API_KEY is configured.");
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    if (queryParams.get("stripe_success")) {
      const amountStr = queryParams.get("amount");
      if (amountStr && user && profile) {
        const amountNum = parseFloat(amountStr);
        updateDoc(doc(db, "users", user.uid), {
          balance: increment(amountNum)
        });
        addDoc(collection(db, "investments"), {
          uid: user.uid,
          userEmail: user.email,
          userName: profile.displayName,
          amount: amountNum,
          type: "DEPOSIT",
          status: "completed",
          timestamp: serverTimestamp(),
          note: "Stripe Deposit"
        });
        setSuccess(`Payment successful! ${formatCurrency(amountNum)} has been added to your balance.`);
      } else {
        setSuccess("Payment successful! Your deposit is being processed.");
      }
      // Clear query params
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (queryParams.get("stripe_cancel")) {
      setError("Payment cancelled.");
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [user, profile]);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedHoldings = React.useMemo(() => {
    let sortableHoldings = [...holdings];
    if (sortConfig !== null) {
      sortableHoldings.sort((a, b) => {
        const marketDataA = prices?.[a.assetType.toLowerCase()];
        const marketDataB = prices?.[b.assetType.toLowerCase()];
        const currentPriceA = marketDataA?.price || a.purchasePrice;
        const currentPriceB = marketDataB?.price || b.purchasePrice;
        const currentValueA = a.quantity * currentPriceA;
        const currentValueB = b.quantity * currentPriceB;
        const totalCostA = a.quantity * a.purchasePrice;
        const totalCostB = b.quantity * b.purchasePrice;
        const profitLossA = currentValueA - totalCostA;
        const profitLossB = currentValueB - totalCostB;
        const plPercentageA = (profitLossA / totalCostA) * 100;
        const plPercentageB = (profitLossB / totalCostB) * 100;

        let aValue: any;
        let bValue: any;

        switch (sortConfig.key) {
          case 'asset': aValue = a.assetType; bValue = b.assetType; break;
          case 'quantity': aValue = a.quantity; bValue = b.quantity; break;
          case 'purchasePrice': aValue = a.purchasePrice; bValue = b.purchasePrice; break;
          case 'marketPrice': aValue = currentPriceA; bValue = currentPriceB; break;
          case 'totalCost': aValue = totalCostA; bValue = totalCostB; break;
          case 'currentValue': aValue = currentValueA; bValue = currentValueB; break;
          case 'pl': aValue = profitLossA; bValue = profitLossB; break;
          case 'plPercentage': aValue = plPercentageA; bValue = plPercentageB; break;
          default: return 0;
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableHoldings;
  }, [holdings, sortConfig, prices]);

  const filteredTransactions = React.useMemo(() => {
    return transactions.filter(tx => {
      const typeMatch = txFilter === "ALL" || tx.type === txFilter;
      if (!typeMatch) return false;
      
      if (startDate || endDate) {
        const txDate = tx.timestamp?.toDate() || new Date();
        // Normalize to start of day for comparison
        const txTime = new Date(txDate.getFullYear(), txDate.getMonth(), txDate.getDate()).getTime();
        
        if (startDate) {
          const start = new Date(startDate + "T00:00:00").getTime();
          if (txTime < start) return false;
        }
        
        if (endDate) {
          const end = new Date(endDate + "T00:00:00").getTime();
          if (txTime > end) return false;
        }
      }
      
      return true;
    });
  }, [transactions, txFilter, startDate, endDate]);

  const sortedTransactions = React.useMemo(() => {
    let sortableTransactions = [...filteredTransactions];
    if (sortConfig !== null) {
      sortableTransactions.sort((a, b) => {
        let aValue: any;
        let bValue: any;

        switch (sortConfig.key) {
          case 'date':
            aValue = a.timestamp?.toDate()?.getTime() || 0;
            bValue = b.timestamp?.toDate()?.getTime() || 0;
            break;
          case 'type':
            aValue = a.type;
            bValue = b.type;
            break;
          case 'amount':
            aValue = a.amount;
            bValue = b.amount;
            break;
          case 'status':
            aValue = a.status;
            bValue = b.status;
            break;
          case 'asset':
            aValue = a.assetType || "";
            bValue = b.assetType || "";
            break;
          default:
            return 0;
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableTransactions;
  }, [filteredTransactions, sortConfig]);

  const sendEmailNotification = async (subject: string, message: string, type: "priceAlerts" | "transactionConfirmations") => {
    const userPrefs = profile?.notificationPreferences || { priceAlerts: true, transactionConfirmations: true };
    if (!userPrefs[type]) {
      console.log(`Skipping ${type} notification as per user preferences.`);
      return;
    }

    try {
      await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: profile?.email,
          subject,
          message,
          type
        }),
      });
    } catch (error) {
      console.error("Error sending email notification:", error);
    }
  };

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, "kyc", user.uid), (doc) => {
      if (doc.exists()) {
        setKycData(doc.data());
      }
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, "investments"), where("uid", "==", user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTransactions(txs.sort((a: any, b: any) => b.timestamp?.seconds - a.timestamp?.seconds));
      });
      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, "holdings"), where("uid", "==", user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const h = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setHoldings(h);
      });
      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, "priceAlerts"), where("uid", "==", user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setPriceAlerts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, "goals"), where("uid", "==", user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setGoals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => unsubscribe();
    }
  }, [user]);

  // Price Alert Trigger Logic
  useEffect(() => {
    if (prices && priceAlerts.length > 0) {
      priceAlerts.forEach(alert => {
        if (alert.status === "active") {
          const currentPrice = prices[alert.asset]?.price;
          if (currentPrice) {
            const target = parseFloat(alert.targetPrice);
            const triggered = alert.condition === "above" ? currentPrice >= target : currentPrice <= target;
            
            if (triggered) {
              setSuccess(`PRICE ALERT: ${alert.asset.toUpperCase()} has reached your target of ${formatCurrency(target)}!`);
              // Mark as triggered in DB
              updateDoc(doc(db, "priceAlerts", alert.id), { status: "triggered", triggeredAt: serverTimestamp() });
              
              // Send email notification
              sendEmailNotification(
                `Price Alert: ${alert.asset.toUpperCase()} Target Reached`,
                `${alert.asset.toUpperCase()} has reached your target price of ${formatCurrency(target)}. Current price: ${formatCurrency(currentPrice)}.`,
                "priceAlerts"
              );
            }
          }
        }
      });
    }
  }, [prices, priceAlerts]);

  const handleAddGoal = async () => {
    if (!user || !goalName || !goalTarget) return;
    try {
      await addDoc(collection(db, "goals"), {
        uid: user.uid,
        name: goalName,
        target: parseFloat(goalTarget),
        deadline: goalDeadline,
        createdAt: serverTimestamp()
      });
      setGoalName("");
      setGoalTarget("");
      setGoalDeadline("");
      setSuccess("Investment goal added successfully.");
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    try {
      await deleteDoc(doc(db, "goals", id));
      setSuccess("Investment goal removed.");
    } catch (err: any) {
      setError(err.message);
    }
  };

  const totalPortfolioValue = React.useMemo(() => {
    const holdingsValue = holdings.reduce((sum, h) => {
      const currentPrice = prices?.[h.assetType.toLowerCase()]?.price || h.purchasePrice;
      return sum + (h.quantity * currentPrice);
    }, 0);
    return profile.balance + holdingsValue;
  }, [profile.balance, holdings, prices]);

  const handleStripeDeposit = async () => {
    if (!user || !profile) return;
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!stripePromise) {
      setError("Stripe is not configured. Please set VITE_STRIPE_PUBLISHABLE_KEY.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numAmount,
          userId: user.uid,
          userEmail: user.email,
        }),
      });

      const session = await response.json();
      if (session.error) throw new Error(session.error);

      const stripe = await stripePromise;
      if (stripe) {
        const { error } = await (stripe as any).redirectToCheckout({
          sessionId: session.id,
        });
        if (error) throw error;
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTransaction = async () => {
    if (!user || !profile) return;
    
    let numAmount = parseFloat(amount);
    let q = parseFloat(quantity);
    const currentPrice = prices?.[selectedAsset]?.price || 0;

    if (activeTab === "invest" || activeTab === "sell" || (activeTab === "withdraw" && withdrawType === "asset")) {
      if (isNaN(q) || q <= 0) {
        setError("Please enter a valid quantity.");
        return;
      }
      numAmount = q * currentPrice;
    } else {
      if (isNaN(numAmount) || numAmount <= 0) {
        setError("Please enter a valid amount.");
        return;
      }
    }

    // ID.me for high-value transactions
    if (numAmount > 10000 && (!kycData || !kycData.idMeVerified)) {
      setError(
        <div className="space-y-2">
          <p>High-value transaction ($10,000+) requires ID.me verification to prevent financial crimes.</p>
          <Link to="/kyc" className="text-gold underline font-bold">Complete ID.me verification now.</Link>
        </div> as any
      );
      return;
    }

    // KYC Withdrawal Limits
    if (activeTab === "withdraw") {
      if (profile.kycStatus !== "approved") {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthlyWithdrawals = transactions
          .filter(t => t.type === "WITHDRAWAL" && t.status !== "rejected" && t.timestamp?.toDate() >= startOfMonth)
          .reduce((sum, t) => sum + t.amount, 0);

        if (monthlyWithdrawals + numAmount > 1000) {
          setError(
            <div className="space-y-2">
              <p>Monthly withdrawal limit reached ($1,000 for unverified accounts).</p>
              <Link to="/kyc" className="text-gold underline font-bold">Verify your identity to increase limits.</Link>
            </div> as any
          );
          return;
        }
      }
    }

    if ((activeTab === "withdraw" && withdrawType === "balance") || activeTab === "invest") {
      if (numAmount > profile.balance) {
        setError("Insufficient balance for this transaction.");
        return;
      }
    }

    if (activeTab === "sell" || (activeTab === "withdraw" && withdrawType === "asset")) {
      const holding = holdings.find(h => h.assetType.toLowerCase() === selectedAsset.toLowerCase());
      if (!holding || holding.quantity < q) {
        setError(`Insufficient ${selectedAsset.toUpperCase()} holdings.`);
        return;
      }
    }

    setLoading(true);
    setError("");
    try {
      const txData: any = {
        uid: user.uid,
        userEmail: user.email,
        userName: profile.displayName,
        amount: numAmount,
        type: activeTab === "deposit" ? "DEPOSIT" : 
              activeTab === "withdraw" ? "WITHDRAWAL" : 
              activeTab === "invest" ? "INVESTMENT" : "SELL",
        status: "pending",
        timestamp: serverTimestamp(),
      };

      if (activeTab === "invest" || activeTab === "sell" || (activeTab === "withdraw" && withdrawType === "asset")) {
        txData.assetType = selectedAsset;
        txData.quantity = q;
        txData.priceAtPurchase = currentPrice;
      }

      const docRef = await addDoc(collection(db, "investments"), txData);
      
      // Send email notification
      sendEmailNotification(
        `Transaction Confirmation: ${txData.type}`,
        `Your ${txData.type.toLowerCase()} of ${formatCurrency(txData.amount)} has been submitted and is currently pending. Transaction ID: ${docRef.id}`,
        "transactionConfirmations"
      );
      
      if (activeTab === "invest") {
        setInvestmentSuccessData({
          id: docRef.id,
          assetType: selectedAsset,
          quantity: q,
          price: currentPrice,
          totalCost: numAmount
        });
      } else {
        setSuccess(`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} request submitted successfully.`);
      }

      setAmount("");
      setQuantity("");
      setShowConfirm(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAlert = async () => {
    if (!user || !alertPrice) return;
    try {
      const target = parseFloat(alertPrice);
      await addDoc(collection(db, "priceAlerts"), {
        uid: user.uid,
        asset: alertAsset,
        targetPrice: target,
        condition: alertCondition,
        action: alertAction,
        status: "active",
        createdAt: serverTimestamp()
      });
      setAlertPrice("");
      setSuccess(`Price alert for ${alertAsset.toUpperCase()} set successfully.`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggle2FA = async () => {
    if (!user || !profile) return;
    try {
      const isEnabling = !profile.twoFactorEnabled;
      // Generate a more standard base32-like secret for the prototype
      const generateSecret = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        let secret = '';
        for (let i = 0; i < 16; i++) {
          secret += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return secret;
      };

      await updateDoc(doc(db, "users", user.uid), {
        twoFactorEnabled: isEnabling,
        twoFactorSecret: isEnabling ? generateSecret() : null
      });
    } catch (err) {
      console.error("Error toggling 2FA:", err);
    }
  };

  // Chart data calculation
  const chartData = transactions
    .filter(t => t.status === "completed")
    .sort((a, b) => a.timestamp?.seconds - b.timestamp?.seconds)
    .reduce((acc: any[], curr: any) => {
      const lastBalance = acc.length > 0 ? acc[acc.length - 1].balance : 0;
      const newBalance = (curr.type === "DEPOSIT" || curr.type === "SELL") ? lastBalance + curr.amount : lastBalance - curr.amount;
      acc.push({
        date: formatDate(curr.timestamp?.toDate() || new Date()),
        balance: newBalance
      });
      return acc;
    }, []);

  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess("");
        setError("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  if (!profile) return null;

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left Column: Financials */}
        <div className="lg:col-span-2 space-y-12">
          {/* Balance Overview */}
          <div className="glass p-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 gold-gradient opacity-5 blur-3xl -mr-32 -mt-32" />
            <div className="flex justify-between items-start mb-8">
              <div>
                <h1 className="text-4xl italic mb-2">Portfolio Growth</h1>
                <p className="text-stone-500 text-xs tracking-widest uppercase font-bold">Real-time performance metrics</p>
              </div>
              <div className="text-right">
                <div className="text-xs text-stone-500 uppercase tracking-widest font-bold mb-1">Available Capital</div>
                <div className="text-4xl font-serif text-white">{formatCurrency(profile.balance)}</div>
              </div>
            </div>

            <div className="h-64 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="date" stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val/1000}k`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#1A1A1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "4px" }}
                      itemStyle={{ color: "#D4AF37" }}
                    />
                    <Area type="monotone" dataKey="balance" stroke="#D4AF37" fillOpacity={1} fill="url(#colorBalance)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-stone-500 text-sm italic">
                  Initialize your first investment to see growth data.
                </div>
              )}
            </div>
          </div>

          {/* Asset Performance Chart */}
          <div className="glass p-10">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-2xl italic mb-1">Asset Performance</h3>
                <p className="text-stone-500 text-[10px] uppercase tracking-widest font-bold">Individual holding analysis</p>
              </div>
              <select 
                value={selectedChartAsset || ""}
                onChange={(e) => setSelectedChartAsset(e.target.value)}
                className="bg-stone-900 border border-white/10 text-xs p-2 text-gold outline-none"
              >
                <option value="" disabled>Select Asset</option>
                {prices && Object.keys(prices).map(asset => (
                  <option key={asset} value={asset}>{asset.toUpperCase()}</option>
                ))}
              </select>
            </div>

            {selectedChartAsset ? (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(() => {
                    const holding = holdings.find(h => h.assetType.toLowerCase() === selectedChartAsset.toLowerCase());
                    const qty = holding?.quantity || 0;
                    const pPrice = holding?.purchasePrice || prices?.[selectedChartAsset.toLowerCase()]?.price || 0;
                    const currentPrice = prices?.[selectedChartAsset.toLowerCase()]?.price || 0;
                    
                    // Filter transactions for this asset to build a real timeline
                    const assetTxs = transactions
                      .filter(t => t.assetType?.toLowerCase() === selectedChartAsset.toLowerCase() && t.status === "completed")
                      .sort((a, b) => (a.timestamp?.seconds || 0) - (b.timestamp?.seconds || 0));

                    if (assetTxs.length > 0) {
                      let runningQty = 0;
                      const timeline = assetTxs.map((tx) => {
                        if (tx.type === "INVESTMENT") runningQty += tx.quantity;
                        if (tx.type === "SELL") runningQty -= tx.quantity;
                        
                        return {
                          name: formatDate(tx.timestamp?.toDate() || new Date()),
                          price: tx.priceAtPurchase || pPrice,
                          purchase: pPrice,
                          value: (tx.priceAtPurchase || pPrice) * runningQty
                        };
                      });

                      // Add current state as final point
                      timeline.push({
                        name: 'Current',
                        price: currentPrice,
                        purchase: pPrice,
                        value: currentPrice * qty
                      });

                      return timeline;
                    }
                    
                    return [
                      { name: 'Start', price: pPrice * 0.95, purchase: pPrice, value: (pPrice * 0.95) * qty },
                      { name: 'Purchase', price: pPrice, purchase: pPrice, value: pPrice * qty },
                      { name: 'Mid', price: (pPrice + currentPrice) / 2 * 1.05, purchase: pPrice, value: ((pPrice + currentPrice) / 2 * 1.05) * qty },
                      { name: 'Current', price: currentPrice, purchase: pPrice, value: currentPrice * qty }
                    ];
                  })()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="left" stroke="rgba(255,255,255,0.2)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="right" orientation="right" stroke="rgba(74, 222, 128, 0.5)" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#1A1A1A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "4px" }}
                      itemStyle={{ fontSize: '10px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
                    <Line yAxisId="left" type="monotone" dataKey="price" stroke="#D4AF37" strokeWidth={2} dot={{ r: 4 }} name="Market Price ($)" />
                    <Line yAxisId="left" type="step" dataKey="purchase" stroke="rgba(255,255,255,0.3)" strokeDasharray="5 5" dot={false} name="Purchase Price ($)" />
                    <Line yAxisId="right" type="monotone" dataKey="value" stroke="#4ade80" strokeWidth={2} dot={{ r: 4 }} name="Total Value ($)" />
                  </LineChart>
                </ResponsiveContainer>
                <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-white/5 border border-white/5 rounded-sm">
                    <div className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">Avg Purchase Price</div>
                    <div className="text-lg font-serif text-white">
                      {formatCurrency(holdings.find(h => h.assetType.toLowerCase() === selectedChartAsset.toLowerCase())?.purchasePrice || 0)}
                    </div>
                  </div>
                  <div className="p-4 bg-white/5 border border-white/5 rounded-sm">
                    <div className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">Current Market Price</div>
                    <div className="text-lg font-serif text-gold">
                      {formatCurrency(prices?.[selectedChartAsset.toLowerCase()]?.price || 0)}
                    </div>
                  </div>
                  <div className="p-4 bg-white/5 border border-white/5 rounded-sm">
                    <div className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">Total Return</div>
                    {(() => {
                      const h = holdings.find(h => h.assetType.toLowerCase() === selectedChartAsset.toLowerCase());
                      if (!h) return <div className="text-lg font-serif text-stone-500">N/A</div>;
                      const currentPrice = prices?.[selectedChartAsset.toLowerCase()]?.price || 0;
                      const perf = ((currentPrice - h.purchasePrice) / h.purchasePrice) * 100;
                      return (
                        <div className={`text-lg font-serif ${perf >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {perf >= 0 ? "+" : ""}{perf.toFixed(2)}%
                        </div>
                      );
                    })()}
                  </div>
                  <div className="p-4 bg-gold/5 border border-gold/10 rounded-sm">
                    <div className="text-[8px] uppercase tracking-widest text-gold font-bold mb-1">Your Total Value</div>
                    <div className="text-lg font-serif text-white">
                      {formatCurrency((holdings.find(h => h.assetType.toLowerCase() === selectedChartAsset.toLowerCase())?.quantity || 0) * (prices?.[selectedChartAsset.toLowerCase()]?.price || 0))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-stone-500 text-sm italic">
                Select an asset to view performance details.
              </div>
            )}
          </div>

          {/* Transaction Section */}
          <div id="transaction-section" className="glass p-10">
            <div className="flex gap-8 mb-10 border-b border-white/5">
              <button 
                onClick={() => setActiveTab("deposit")}
                className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all ${activeTab === "deposit" ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
              >
                Deposit
              </button>
              <button 
                onClick={() => setActiveTab("invest")}
                className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all ${activeTab === "invest" ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
              >
                Invest
              </button>
              <button 
                onClick={() => setActiveTab("sell")}
                className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all ${activeTab === "sell" ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
              >
                Sell
              </button>
              <button 
                onClick={() => setActiveTab("withdraw")}
                className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all ${activeTab === "withdraw" ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
              >
                Withdraw
              </button>
              <button 
                onClick={() => setActiveTab("goals")}
                className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all ${activeTab === "goals" ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
              >
                Goals
              </button>
              <button 
                onClick={() => setActiveTab("ai")}
                className={`pb-4 text-xs tracking-widest font-bold uppercase transition-all ${activeTab === "ai" ? "text-gold border-b-2 border-gold" : "text-stone-500 hover:text-white"}`}
              >
                AI Advisor
              </button>
            </div>

            <div className="space-y-6">
              {activeTab === "ai" && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="p-6 bg-gold/5 border border-gold/10 rounded-sm">
                    <h4 className="text-lg font-serif text-gold mb-2 italic">Strategic AI Advisor</h4>
                    <p className="text-stone-400 text-xs leading-relaxed mb-4">
                      Consult our Gemini-powered advisor for market insights, portfolio optimization, and strategic mineral resource analysis.
                    </p>
                    <div className="space-y-4">
                      <textarea 
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g., How should I diversify my portfolio given the current lithium price surge?"
                        className="w-full bg-stone-900 border border-white/10 p-4 text-white text-sm focus:border-gold outline-none transition-all h-24 resize-none"
                      />
                      <button 
                        onClick={handleAiConsult}
                        disabled={aiLoading || !aiPrompt.trim()}
                        className="w-full bg-gold text-stone-950 py-4 text-xs font-bold uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
                      >
                        {aiLoading ? "Analyzing Market Data..." : "Consult Advisor"}
                      </button>
                    </div>
                  </div>

                  {aiResponse && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-6 bg-stone-900 border border-white/5 rounded-sm"
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <Shield className="w-4 h-4 text-gold" />
                        <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Advisor Insights</span>
                      </div>
                      <div className="text-sm text-stone-300 leading-relaxed whitespace-pre-wrap font-serif italic">
                        {aiResponse}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
              {activeTab === "invest" || activeTab === "sell" ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Select Asset</label>
                      <select 
                        value={selectedAsset}
                        onChange={(e) => setSelectedAsset(e.target.value)}
                        className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all appearance-none"
                      >
                        {prices && Object.keys(prices).map(asset => (
                          <option key={asset} value={asset}>{asset.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Quantity</label>
                      <input 
                        type="number" 
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  {prices?.[selectedAsset] && (
                    <div className="flex justify-between items-center p-4 bg-gold/5 border border-gold/10">
                      <div>
                        <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">{activeTab === "invest" ? "Estimated Cost" : "Estimated Return"}</div>
                        <div className="text-xl font-serif text-white">
                          {formatCurrency(parseFloat(quantity || "0") * prices[selectedAsset].price)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Market Price</div>
                        <div className="text-sm font-serif text-gold">{formatCurrency(prices[selectedAsset].price)} / {prices[selectedAsset].unit}</div>
                      </div>
                    </div>
                  )}
                </>
              ) : activeTab === "withdraw" ? (
                <div className="space-y-6">
                  {/* Withdrawal Limits Info */}
                  <div className="p-6 bg-stone-900/50 border border-white/5 rounded-sm space-y-4">
                    <div className="flex items-center gap-2">
                      <Shield size={14} className="text-gold" />
                      <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold">Withdrawal Limits & Requirements</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className={`p-3 rounded-sm border ${profile.kycStatus === "approved" ? "bg-gold/5 border-gold/20" : "bg-white/5 border-white/10"}`}>
                        <p className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">Monthly Limit</p>
                        <p className="text-lg font-serif text-white">
                          {profile.kycStatus === "approved" ? "$50,000.00" : "$1,000.00"}
                        </p>
                        {profile.kycStatus !== "approved" && (
                          <Link to="/kyc" className="text-[8px] text-gold underline uppercase tracking-widest font-bold mt-1 block">Verify for $50k limit</Link>
                        )}
                      </div>
                      <div className={`p-3 rounded-sm border ${profile.idMeVerified ? "bg-gold/5 border-gold/20" : "bg-white/5 border-white/10"}`}>
                        <p className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">High-Value Transactions</p>
                        <p className="text-sm text-white font-medium">
                          {profile.idMeVerified ? "ID.me Verified" : "ID.me Required for $10k+"}
                        </p>
                        {!profile.idMeVerified && (
                          <p className="text-[8px] text-stone-500 uppercase tracking-widest font-bold mt-1">Required for single tx {">"} $10,000</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 p-1 bg-stone-900 border border-white/5 rounded-sm">
                    <button 
                      onClick={() => setWithdrawType("balance")}
                      className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest transition-all ${withdrawType === "balance" ? "bg-gold text-stone-950" : "text-stone-500 hover:text-white"}`}
                    >
                      Balance (USD)
                    </button>
                    <button 
                      onClick={() => setWithdrawType("asset")}
                      className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest transition-all ${withdrawType === "asset" ? "bg-gold text-stone-950" : "text-stone-500 hover:text-white"}`}
                    >
                      Physical Asset
                    </button>
                  </div>

                  {withdrawType === "balance" ? (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Amount (USD)</label>
                        <button 
                          onClick={() => setAmount(profile?.balance?.toString() || "0")}
                          className="text-[8px] uppercase tracking-widest text-gold hover:text-white font-bold transition-colors"
                        >
                          Withdraw All Balance
                        </button>
                      </div>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gold font-bold">$</span>
                        <input 
                          type="number" 
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="w-full bg-stone-900 border border-white/10 p-4 pl-8 text-white focus:border-gold outline-none transition-all"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Select Asset</label>
                          <select 
                            value={selectedAsset}
                            onChange={(e) => setSelectedAsset(e.target.value)}
                            className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all appearance-none"
                          >
                            {prices && Object.keys(prices).map(asset => (
                              <option key={asset} value={asset}>{asset.toUpperCase()}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Quantity</label>
                            <button 
                              onClick={() => {
                                const h = holdings.find(h => h.assetType.toLowerCase() === selectedAsset.toLowerCase());
                                if (h) setQuantity(h.quantity.toString());
                              }}
                              className="text-[8px] uppercase tracking-widest text-gold hover:text-white font-bold transition-colors"
                            >
                              Max Available
                            </button>
                          </div>
                          <input 
                            type="number" 
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                      {prices?.[selectedAsset] && (
                        <div className="flex justify-between items-center p-4 bg-gold/5 border border-gold/10">
                          <div>
                            <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Estimated Value</div>
                            <div className="text-xl font-serif text-white">
                              {formatCurrency(parseFloat(quantity || "0") * prices[selectedAsset].price)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Market Price</div>
                            <div className="text-sm font-serif text-gold">{formatCurrency(prices[selectedAsset].price)} / {prices[selectedAsset].unit}</div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : activeTab === "goals" ? (
                <div className="space-y-8">
                  <div className="p-6 bg-stone-900/50 border border-white/5 rounded-sm space-y-6">
                    <div className="flex items-center gap-2">
                      <Target size={16} className="text-gold" />
                      <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold">Set New Investment Goal</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold block">Goal Name</label>
                        <input 
                          type="text" 
                          value={goalName}
                          onChange={(e) => setGoalName(e.target.value)}
                          className="w-full bg-stone-900 border border-white/10 p-3 text-white text-xs focus:border-gold outline-none transition-all"
                          placeholder="e.g. Retirement"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold block">Target Amount (USD)</label>
                        <input 
                          type="number" 
                          value={goalTarget}
                          onChange={(e) => setGoalTarget(e.target.value)}
                          className="w-full bg-stone-900 border border-white/10 p-3 text-white text-xs focus:border-gold outline-none transition-all"
                          placeholder="0.00"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold block">Target Deadline (Optional)</label>
                        <input 
                          type="date" 
                          value={goalDeadline}
                          onChange={(e) => setGoalDeadline(e.target.value)}
                          className="w-full bg-stone-900 border border-white/10 p-3 text-white text-xs focus:border-gold outline-none transition-all"
                        />
                      </div>
                    </div>
                    <button 
                      onClick={handleAddGoal}
                      disabled={!goalName || !goalTarget}
                      className="w-full py-3 bg-gold text-stone-950 text-[10px] font-bold uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
                    >
                      ADD INVESTMENT GOAL
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {goals.map(goal => {
                      const progress = Math.min((totalPortfolioValue / goal.target) * 100, 100);
                      return (
                        <div key={goal.id} className="p-6 bg-white/5 border border-white/5 rounded-sm relative group overflow-hidden">
                          <div className="flex justify-between items-start mb-6">
                            <div>
                              <h5 className="text-lg italic text-white mb-1">{goal.name}</h5>
                              <p className="text-[8px] uppercase tracking-widest text-stone-500 font-bold">
                                Target: {formatCurrency(goal.target)} {goal.deadline && `• Deadline: ${goal.deadline}`}
                              </p>
                            </div>
                            <button 
                              onClick={() => handleDeleteGoal(goal.id)}
                              className="p-2 text-stone-700 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <div className="space-y-2">
                            <div className="flex justify-between items-end">
                              <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Progress</span>
                              <span className="text-sm font-serif text-gold">{progress.toFixed(1)}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-stone-900 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                className="h-full gold-gradient"
                              />
                            </div>
                            <div className="flex justify-between text-[8px] uppercase tracking-widest font-bold">
                              <span className="text-stone-600">Current: {formatCurrency(totalPortfolioValue)}</span>
                              <span className="text-stone-600">Remaining: {formatCurrency(Math.max(goal.target - totalPortfolioValue, 0))}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {goals.length === 0 && (
                      <div className="md:col-span-2 py-12 text-center border border-dashed border-white/10 rounded-sm">
                        <Target size={32} className="text-stone-800 mx-auto mb-4" />
                        <p className="text-stone-500 text-xs italic">No investment goals set yet. Start planning your future today.</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Deposit Limits Info */}
                  <div className="p-6 bg-stone-900/50 border border-white/5 rounded-sm space-y-4">
                    <div className="flex items-center gap-2">
                      <Shield size={14} className="text-gold" />
                      <h4 className="text-[10px] uppercase tracking-widest text-gold font-bold">Deposit Limits & Verification</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className={`p-3 rounded-sm border ${profile.kycStatus === "approved" ? "bg-gold/5 border-gold/20" : "bg-white/5 border-white/10"}`}>
                        <p className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">Standard Deposit</p>
                        <p className="text-lg font-serif text-white">
                          {profile.kycStatus === "approved" ? "Unlimited" : "$5,000.00 / Day"}
                        </p>
                        {profile.kycStatus !== "approved" && (
                          <Link to="/kyc" className="text-[8px] text-gold underline uppercase tracking-widest font-bold mt-1 block">Verify for Unlimited</Link>
                        )}
                      </div>
                      <div className={`p-3 rounded-sm border ${profile.idMeVerified ? "bg-gold/5 border-gold/20" : "bg-white/5 border-white/10"}`}>
                        <p className="text-[8px] uppercase tracking-widest text-stone-500 font-bold mb-1">High-Value Deposits</p>
                        <p className="text-sm text-white font-medium">
                          {profile.idMeVerified ? "ID.me Verified" : "ID.me Required for $10k+"}
                        </p>
                        {!profile.idMeVerified && (
                          <p className="text-[8px] text-stone-500 uppercase tracking-widest font-bold mt-1">Required for single tx {">"} $10,000</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Amount (USD)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gold font-bold">$</span>
                      <input 
                        type="number" 
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full bg-stone-900 border border-white/10 p-4 pl-8 text-white focus:border-gold outline-none transition-all"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="pt-4">
                      <button 
                        onClick={handleStripeDeposit}
                        disabled={loading || !amount}
                        className="w-full bg-[#635bff] hover:bg-[#5851e0] text-white py-4 text-xs tracking-widest font-bold uppercase flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      >
                        <CreditCard size={14} />
                        Pay with Stripe
                      </button>
                      <p className="text-[8px] text-stone-500 uppercase tracking-widest font-bold mt-2 text-center">
                        Secure payment processing via Stripe
                      </p>
                    </div>
                  </div>
                </div>
              )}
              {activeTab !== "goals" && (
                <button 
                  onClick={() => setShowConfirm(true)}
                  className="w-full btn-gold py-4 text-xs tracking-widest font-bold uppercase"
                >
                  {activeTab === "deposit" ? "Initialize Deposit" : 
                   activeTab === "withdraw" ? "Request Withdrawal" : 
                   activeTab === "invest" ? "Confirm Investment" : "Confirm Sale"}
                </button>
              )}
            </div>
          </div>

          {/* Transaction History */}
          <div id="transaction-history" className="glass p-10">
              <div className="flex flex-col gap-6 mb-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl italic">Transaction History</h3>
                  {(txFilter !== "ALL" || startDate || endDate) && (
                    <button 
                      onClick={() => { setTxFilter("ALL"); setStartDate(""); setEndDate(""); }}
                      className="text-[10px] uppercase tracking-widest text-gold hover:text-white font-bold transition-all flex items-center gap-2 bg-gold/10 px-3 py-1.5 rounded-sm"
                    >
                      <X size={12} /> Clear All Filters
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-end gap-6">
                  <div className="space-y-2">
                    <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold block">Date Range</label>
                    <div className="flex items-center gap-2 bg-stone-900 border border-white/5 p-2 rounded-sm">
                      <input 
                        type="date" 
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="bg-transparent text-[10px] text-stone-400 uppercase tracking-widest font-bold outline-none border-none cursor-pointer"
                      />
                      <span className="text-stone-700 text-[10px]">to</span>
                      <input 
                        type="date" 
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="bg-transparent text-[10px] text-stone-400 uppercase tracking-widest font-bold outline-none border-none cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold block">Transaction Type</label>
                    <div className="flex gap-2 p-1 bg-stone-900 border border-white/5 rounded-sm overflow-x-auto no-scrollbar">
                      {["ALL", "DEPOSIT", "WITHDRAWAL", "INVESTMENT", "SELL", "ADJUSTMENT"].map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setTxFilter(filter as any)}
                          className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${
                            txFilter === filter 
                              ? "bg-gold text-stone-950" 
                              : "text-stone-500 hover:text-white"
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5">
                    {[
                      { key: 'date', label: 'Date' },
                      { key: 'type', label: 'Type' },
                      { key: 'asset', label: 'Asset' },
                      { key: 'amount', label: 'Amount' },
                      { key: 'status', label: 'Status' },
                    ].map((col) => (
                      <th 
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        className="pb-4 text-[10px] uppercase tracking-widest text-stone-500 font-bold cursor-pointer hover:text-gold transition-colors"
                      >
                        <div className="flex items-center gap-1">
                          {col.label}
                          {sortConfig?.key === col.key && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sortedTransactions.map((tx) => (
                    <tr key={tx.id} className="group hover:bg-white/5 transition-all">
                      <td className="py-4 text-xs text-stone-400 font-serif">
                        {formatDate(tx.timestamp?.toDate() || new Date())}
                      </td>
                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          <div className={`p-1.5 rounded-full ${
                            tx.type === "DEPOSIT" || 
                            tx.type === "SELL" || 
                            (tx.type === "ADJUSTMENT" && tx.direction === "in") 
                              ? "bg-green-500/10 text-green-500" 
                              : "bg-gold/10 text-gold"
                          }`}>
                            {tx.type === "DEPOSIT" || 
                             tx.type === "SELL" || 
                             (tx.type === "ADJUSTMENT" && tx.direction === "in") 
                               ? <ArrowUpRight size={10} /> 
                               : <ArrowDownLeft size={10} />}
                          </div>
                          <span className="text-[10px] font-bold text-white uppercase tracking-widest">{tx.type}</span>
                        </div>
                      </td>
                      <td className="py-4 text-[10px] text-stone-500 uppercase tracking-widest font-bold">
                        {tx.assetType || "—"}
                      </td>
                      <td className="py-4">
                        <div className={`text-sm font-serif font-bold ${
                          tx.type === "DEPOSIT" || 
                          tx.type === "SELL" || 
                          (tx.type === "ADJUSTMENT" && tx.direction === "in") 
                            ? "text-white" 
                            : "text-stone-400"
                        }`}>
                          {tx.type === "DEPOSIT" || 
                           tx.type === "SELL" || 
                           (tx.type === "ADJUSTMENT" && tx.direction === "in") 
                             ? "+" 
                             : "-"}{formatCurrency(tx.amount)}
                        </div>
                      </td>
                      <td className="py-4">
                        <div className={`text-[10px] uppercase tracking-widest font-bold ${
                          tx.status === "completed" ? "text-green-500" : 
                          tx.status === "pending" ? "text-orange-500" : "text-red-500"
                        }`}>
                          {tx.status}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {sortedTransactions.length === 0 && (
                <div className="text-center py-12 text-stone-500 text-sm italic">
                  No transactions found for the selected criteria.
                </div>
              )}
            </div>
          </div>

          {/* Asset Holdings Section */}
          <div id="asset-holdings" className="glass p-10">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl italic">Asset Holdings</h3>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-stone-500">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                Live Market Data
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5">
                    {[
                      { key: 'asset', label: 'Asset' },
                      { key: 'quantity', label: 'Quantity' },
                      { key: 'purchasePrice', label: 'Average Purchase Price' },
                      { key: 'marketPrice', label: 'Current Market Price' },
                      { key: 'totalCost', label: 'Total Cost' },
                      { key: 'currentValue', label: 'Total Value' },
                      { key: 'pl', label: 'Profit/Loss' },
                    ].map((col) => (
                      <th 
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        className="pb-4 text-[10px] uppercase tracking-widest text-stone-500 font-bold cursor-pointer hover:text-gold transition-colors"
                      >
                        <div className="flex items-center gap-1">
                          {col.label}
                          {sortConfig?.key === col.key && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-stone-500 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sortedHoldings.map((holding) => {
                    const marketData = prices?.[holding.assetType.toLowerCase()];
                    const currentPrice = marketData?.price || holding.purchasePrice;
                    const currentValue = holding.quantity * currentPrice;
                    const totalCost = holding.quantity * holding.purchasePrice;
                    const profitLoss = currentValue - totalCost;
                    const plPercentage = (profitLoss / totalCost) * 100;

                    return (
                      <tr key={holding.id} className="group hover:bg-white/5 transition-all">
                        <td className="py-6">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-gold/10 rounded-full text-gold">
                              <Package size={14} />
                            </div>
                            <span className="text-sm font-bold text-white uppercase tracking-widest">{holding.assetType}</span>
                          </div>
                        </td>
                        <td className="py-6 text-sm font-serif text-stone-300">
                          {holding.quantity} <span className="text-[10px] uppercase tracking-widest font-bold text-stone-600">{marketData?.unit || ""}</span>
                        </td>
                        <td className="py-6 text-sm font-serif text-stone-300">{formatCurrency(holding.purchasePrice)}</td>
                        <td className="py-6 text-sm font-serif text-white">
                          {formatCurrency(currentPrice)}
                        </td>
                        <td className="py-6 text-sm font-serif text-stone-400">{formatCurrency(totalCost)}</td>
                        <td className="py-6 text-sm font-serif text-white font-bold">{formatCurrency(currentValue)}</td>
                        <td className="py-6">
                          <div className={`text-sm font-serif ${profitLoss >= 0 ? "text-green-500" : "text-red-500"}`}>
                            {profitLoss >= 0 ? "+" : ""}{formatCurrency(profitLoss)}
                          </div>
                          <div className={`text-[10px] font-bold uppercase tracking-widest ${profitLoss >= 0 ? "text-green-500" : "text-red-500"}`}>
                            {profitLoss >= 0 ? <TrendingUp size={10} className="inline mr-1" /> : <TrendingDown size={10} className="inline mr-1" />}
                            {plPercentage.toFixed(2)}%
                          </div>
                        </td>
                        <td className="py-6 text-right">
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => {
                                setSelectedAsset(holding.assetType.toLowerCase());
                                setQuantity("");
                                setAmount("");
                                setActiveTab("invest");
                                document.getElementById('transaction-section')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="px-3 py-1 bg-gold/10 text-gold text-[8px] font-bold uppercase tracking-widest hover:bg-gold hover:text-stone-950 transition-all"
                            >
                              BUY
                            </button>
                            <button 
                              onClick={() => {
                                setSelectedAsset(holding.assetType.toLowerCase());
                                setQuantity("");
                                setAmount("");
                                setWithdrawType("asset");
                                setActiveTab("withdraw");
                                document.getElementById('transaction-section')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="px-3 py-1 bg-white/5 text-white text-[8px] font-bold uppercase tracking-widest hover:bg-white hover:text-stone-950 transition-all"
                            >
                              SELL
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {holdings.length === 0 && (
                <div className="text-center py-12 text-stone-500 text-sm italic">
                  No active asset holdings found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Profile & Security */}
        <div className="space-y-8">
          {/* Security & Referral Settings */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><Shield size={20} /></div>
              <h3 className="text-xl italic">Security & Referral</h3>
            </div>
            
            <div className="space-y-6">
              {/* 2FA Toggle */}
              <div className="p-4 bg-stone-900/50 border border-white/5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs font-bold text-white uppercase tracking-widest">Two-Factor Auth</div>
                    <p className="text-[8px] text-stone-500 uppercase tracking-tighter mt-0.5">Secure your account with TOTP</p>
                  </div>
                  <button 
                    onClick={toggle2FA}
                    className={`relative w-10 h-5 rounded-full transition-colors duration-300 focus:outline-none ${
                      profile.twoFactorEnabled ? "bg-gold" : "bg-stone-700"
                    }`}
                  >
                    <motion.div 
                      animate={{ x: profile.twoFactorEnabled ? 22 : 2 }}
                      className="absolute top-1 w-3 h-3 bg-white rounded-full shadow-sm"
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>

                <AnimatePresence>
                  {profile.twoFactorEnabled && profile.twoFactorSecret && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 border-t border-white/5 space-y-6">
                        <div className="flex flex-col items-center text-center">
                          <p className="text-[10px] uppercase tracking-widest text-stone-500 mb-4 font-bold">1. Scan QR Code</p>
                          <div className="bg-white p-3 inline-block rounded-sm mb-3">
                            <QRCodeSVG 
                              value={`otpauth://totp/GoodwillMining:${profile.email}?secret=${profile.twoFactorSecret}&issuer=GoodwillMining`} 
                              size={140}
                              level="H"
                            />
                          </div>
                          <p className="text-[8px] text-stone-600 italic max-w-[200px]">
                            Use Google Authenticator or Authy to scan this code.
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-stone-500 mb-2 font-bold">2. Manual Entry Key</p>
                          <div className="flex items-center justify-between bg-stone-950 p-3 border border-white/5 rounded-sm">
                            <span className="text-sm font-mono text-gold tracking-widest select-all">{profile.twoFactorSecret}</span>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(profile.twoFactorSecret || "");
                                setSuccess("Secret key copied to clipboard!");
                              }}
                              className="p-2 text-stone-500 hover:text-gold transition-all"
                              title="Copy to clipboard"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                        </div>
                        
                        <div className="p-3 bg-gold/5 border border-gold/10 rounded-sm flex items-start gap-3">
                          <AlertCircle size={14} className="text-gold shrink-0 mt-0.5" />
                          <p className="text-[8px] text-stone-400 leading-relaxed">
                            <span className="text-gold font-bold uppercase">Important:</span> Save this secret key in a secure place. If you lose access to your authenticator app, you will need this key to recover your account.
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="h-px bg-white/5" />

              {/* Notification Preferences */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <BellRing size={16} className="text-gold" />
                  <h4 className="text-sm font-bold text-white uppercase tracking-widest">Notifications</h4>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-white uppercase tracking-widest">Price Alerts</div>
                      <p className="text-[8px] text-stone-500 uppercase tracking-tighter">Email alerts for target prices</p>
                    </div>
                    <button 
                      onClick={() => updateDoc(doc(db, "users", profile.uid), {
                        "notificationPreferences.priceAlerts": !profile.notificationPreferences?.priceAlerts
                      })}
                      className={`relative w-8 h-4 rounded-full transition-colors duration-300 focus:outline-none ${
                        profile.notificationPreferences?.priceAlerts ? "bg-gold" : "bg-stone-700"
                      }`}
                    >
                      <motion.div 
                        animate={{ x: profile.notificationPreferences?.priceAlerts ? 18 : 2 }}
                        className="absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-white uppercase tracking-widest">Transactions</div>
                      <p className="text-[8px] text-stone-500 uppercase tracking-tighter">Email confirmations for activity</p>
                    </div>
                    <button 
                      onClick={() => updateDoc(doc(db, "users", profile.uid), {
                        "notificationPreferences.transactionConfirmations": !profile.notificationPreferences?.transactionConfirmations
                      })}
                      className={`relative w-8 h-4 rounded-full transition-colors duration-300 focus:outline-none ${
                        profile.notificationPreferences?.transactionConfirmations ? "bg-gold" : "bg-stone-700"
                      }`}
                    >
                      <motion.div 
                        animate={{ x: profile.notificationPreferences?.transactionConfirmations ? 18 : 2 }}
                        className="absolute top-0.5 w-3 h-3 bg-white rounded-full shadow-sm"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div className="h-px bg-white/5" />

              {/* Referral Section */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Share2 size={16} className="text-gold" />
                  <h4 className="text-sm font-bold text-white uppercase tracking-widest">Referral Program</h4>
                </div>
                <p className="text-[10px] text-stone-500 mb-4 font-light leading-relaxed">
                  Earn a <span className="text-gold font-bold">10% bonus</span> on your referrals' first investment. Share your unique code below.
                </p>
                <div className="bg-stone-900 p-4 border border-white/10 flex justify-between items-center">
                  <span className="text-gold font-bold tracking-widest">{profile.referralCode}</span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(profile.referralCode);
                      setSuccess("Referral code copied to clipboard!");
                    }}
                    className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-stone-500 hover:text-gold transition-all group"
                  >
                    <Copy size={12} className="group-hover:scale-110 transition-transform" />
                    COPY CODE
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Price Alerts */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><Bell size={20} /></div>
              <h3 className="text-xl italic">Price Alerts</h3>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold">Asset</label>
                  <select 
                    value={alertAsset}
                    onChange={(e) => setAlertAsset(e.target.value)}
                    className="w-full bg-stone-900 border border-white/10 text-[10px] p-2 text-white outline-none"
                  >
                    {prices && Object.keys(prices).map(asset => (
                      <option key={asset} value={asset}>{asset.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold">Target Price</label>
                  <input 
                    type="number"
                    value={alertPrice}
                    onChange={(e) => setAlertPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-stone-900 border border-white/10 text-[10px] p-2 text-white outline-none"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold">Condition</label>
                  <select 
                    value={alertCondition}
                    onChange={(e) => setAlertCondition(e.target.value as any)}
                    className="w-full bg-stone-900 border border-white/10 text-[10px] p-2 text-white outline-none"
                  >
                    <option value="above">Price Above (≥)</option>
                    <option value="below">Price Below (≤)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] uppercase tracking-widest text-stone-500 font-bold">Action</label>
                  <select 
                    value={alertAction}
                    onChange={(e) => setAlertAction(e.target.value as any)}
                    className="w-full bg-stone-900 border border-white/10 text-[10px] p-2 text-white outline-none"
                  >
                    <option value="notify">In-App Notification</option>
                    <option value="email">Email Alert (Verified)</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={handleAddAlert}
                className="w-full py-3 bg-gold text-stone-950 text-[10px] font-bold uppercase tracking-widest hover:bg-white transition-all mt-2"
              >
                SET PRICE ALERT
              </button>

              <div className="h-px bg-white/5 my-4" />

              <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                {priceAlerts.map(alert => (
                  <div key={alert.id} className="flex items-center justify-between p-3 bg-stone-900/50 border border-white/5">
                    <div className="flex items-center gap-3">
                      <div className={`p-1.5 rounded-full ${alert.status === 'active' ? 'bg-gold/10 text-gold' : 'bg-green-500/10 text-green-500'}`}>
                        {alert.status === 'active' ? <Bell size={12} /> : <CheckCircle size={12} />}
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-white uppercase tracking-widest">{alert.asset}</div>
                        <div className="text-[8px] text-stone-500">
                          {alert.condition === 'above' ? '≥' : '≤'} {formatCurrency(alert.targetPrice)} 
                          <span className="mx-1">•</span> 
                          {alert.action === 'email' ? 'Email' : 'Notify'}
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => updateDoc(doc(db, "priceAlerts", alert.id), { status: alert.status === "active" ? "paused" : "active" })}
                      className="text-[8px] uppercase tracking-widest font-bold text-stone-600 hover:text-white"
                    >
                      {alert.status === "active" ? "PAUSE" : "RESUME"}
                    </button>
                  </div>
                ))}
                {priceAlerts.length === 0 && (
                  <div className="text-center py-4 text-stone-600 text-[10px] italic">No active alerts.</div>
                )}
              </div>
            </div>
          </div>

          {/* Reports */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><FileText size={20} /></div>
              <h3 className="text-xl italic">Investor Reports</h3>
            </div>
            <div className="space-y-4">
              {[
                { name: "Q4 2025 Financial Report", date: "Jan 15, 2026" },
                { name: "Sustainability Audit 2025", date: "Dec 20, 2025" },
                { name: "Mineral Reserve Update", date: "Nov 05, 2025" },
              ].map((report, i) => (
                <div key={i} className="flex items-center justify-between group cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-gold transition-all">{report.name}</div>
                    <div className="text-[10px] text-stone-500">{report.date}</div>
                  </div>
                  <ArrowUpRight size={14} className="text-stone-700 group-hover:text-gold transition-all" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-6"
            onClick={() => setShowConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="glass w-full max-w-md p-10 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <AlertCircle size={60} className="text-gold mx-auto mb-6" />
              <h3 className="text-3xl italic mb-4">Confirm {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</h3>
              <p className="text-stone-500 text-sm font-light leading-relaxed mb-8">
                {activeTab === "invest" ? (
                  <>You are about to invest in <span className="text-white font-bold">{quantity} {prices?.[selectedAsset]?.unit} of {selectedAsset.toUpperCase()}</span> for an estimated cost of <span className="text-white font-bold">{formatCurrency(parseFloat(quantity || "0") * (prices?.[selectedAsset]?.price || 0))}</span>.</>
                ) : activeTab === "sell" ? (
                  <>You are about to sell <span className="text-white font-bold">{quantity} {prices?.[selectedAsset]?.unit} of {selectedAsset.toUpperCase()}</span> for an estimated return of <span className="text-white font-bold">{formatCurrency(parseFloat(quantity || "0") * (prices?.[selectedAsset]?.price || 0))}</span>.</>
                ) : (
                  <>You are about to {activeTab === "deposit" ? "initialize a deposit of" : "request a withdrawal of"} <span className="text-white font-bold">{formatCurrency(parseFloat(amount || "0"))}</span>.</>
                )}
                {(activeTab === "withdraw" || activeTab === "invest" || activeTab === "sell") && " This request will undergo a compliance review before execution."}
              </p>

              {(activeTab === "invest" || activeTab === "sell") && (
                <div className="mb-8 p-4 bg-white/5 border border-white/10 text-left">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">
                      {activeTab === "sell" ? "Estimated Realized P/L" : "Current Holding P/L"}
                    </span>
                    {(() => {
                      const holding = holdings.find(h => h.assetType.toLowerCase() === selectedAsset.toLowerCase());
                      if (!holding) return <span className="text-stone-500 text-[10px]">N/A</span>;
                      const currentPrice = prices?.[selectedAsset]?.price || 0;
                      const q = activeTab === "sell" ? parseFloat(quantity || "0") : holding.quantity;
                      const pl = (currentPrice - holding.purchasePrice) * q;
                      const plPercentage = ((currentPrice - holding.purchasePrice) / holding.purchasePrice) * 100;
                      return (
                        <div className="text-right">
                          <div className={`text-sm font-serif ${pl >= 0 ? "text-green-500" : "text-red-500"}`}>
                            {pl >= 0 ? "+" : ""}{formatCurrency(pl)}
                          </div>
                          <div className={`text-[8px] font-bold uppercase tracking-widest ${pl >= 0 ? "text-green-500" : "text-red-500"}`}>
                            {pl >= 0 ? <TrendingUp size={8} className="inline mr-1" /> : <TrendingDown size={8} className="inline mr-1" />}
                            {plPercentage.toFixed(2)}%
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="text-[8px] text-stone-600 italic">
                    {activeTab === "sell" 
                      ? "Profit/Loss realized on the quantity being sold." 
                      : "Performance of your existing holdings in this asset."}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-4">
                <div className="flex gap-4">
                  <button onClick={() => setShowConfirm(false)} className="flex-1 btn-outline py-4 text-xs font-bold uppercase tracking-widest">Cancel</button>
                  <button 
                    onClick={handleTransaction} 
                    disabled={loading}
                    className="flex-1 btn-gold py-4 text-xs font-bold uppercase tracking-widest"
                  >
                    {loading ? "PROCESSING..." : "CONFIRM"}
                  </button>
                </div>
                <button 
                  onClick={() => {
                    setShowConfirm(false);
                    document.getElementById('asset-holdings')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-[10px] uppercase tracking-widest font-bold text-stone-500 hover:text-white flex items-center justify-center gap-2"
                >
                  <Package size={14} />
                  View Asset Holdings
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Investment Success Modal */}
      <AnimatePresence>
        {investmentSuccessData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-6"
            onClick={() => setInvestmentSuccessData(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="glass w-full max-w-md p-10 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle size={40} className="text-green-500" />
              </div>
              <h3 className="text-3xl italic mb-2">Investment Successful</h3>
              <p className="text-stone-500 text-xs tracking-widest uppercase font-bold mb-8">Transaction Details</p>
              
              <div className="space-y-4 mb-8 text-left">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Transaction ID</span>
                  <span className="text-[10px] font-mono text-gold uppercase">{investmentSuccessData.id}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Asset Type</span>
                  <span className="text-sm font-bold text-white uppercase tracking-widest">{investmentSuccessData.assetType}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Quantity</span>
                  <span className="text-sm font-serif text-white">{investmentSuccessData.quantity} {prices?.[investmentSuccessData.assetType]?.unit}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Price</span>
                  <span className="text-sm font-serif text-white">{formatCurrency(investmentSuccessData.price)}</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Total Cost</span>
                  <span className="text-xl font-serif text-gold">{formatCurrency(investmentSuccessData.totalCost)}</span>
                </div>
                {(() => {
                  const holding = holdings.find(h => h.assetType.toLowerCase() === investmentSuccessData.assetType.toLowerCase());
                  if (!holding) return null;
                  const pl = (investmentSuccessData.price - holding.purchasePrice) * holding.quantity;
                  const plPercentage = ((investmentSuccessData.price - holding.purchasePrice) / holding.purchasePrice) * 100;
                  return (
                    <div className="flex justify-between items-center py-3 border-t border-white/5">
                      <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Holding P/L</span>
                      <div className="text-right">
                        <div className={`text-sm font-serif ${pl >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {pl >= 0 ? "+" : ""}{formatCurrency(pl)}
                        </div>
                        <div className={`text-[8px] font-bold uppercase tracking-widest ${pl >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {plPercentage.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="flex flex-col gap-4">
                <button 
                  onClick={() => {
                    setInvestmentSuccessData(null);
                    document.getElementById('asset-holdings')?.scrollIntoView({ behavior: 'smooth' });
                  }} 
                  className="w-full btn-outline py-4 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  <Package size={16} />
                  View Asset Holdings
                </button>
                <button 
                  onClick={() => {
                    setInvestmentSuccessData(null);
                    document.getElementById('transaction-history')?.scrollIntoView({ behavior: 'smooth' });
                  }} 
                  className="w-full btn-gold py-4 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  <FileText size={16} />
                  View Transaction History
                </button>
                <button 
                  onClick={() => setInvestmentSuccessData(null)} 
                  className="w-full text-[10px] uppercase tracking-widest font-bold text-stone-500 hover:text-white transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success/Error Toasts */}
      <AnimatePresence>
        {(success || error) && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-8 right-8 p-6 glass flex items-center gap-4 z-50 ${success ? "border-green-500/20" : "border-red-500/20"}`}
          >
            {success ? <CheckCircle className="text-green-500" /> : <AlertCircle className="text-red-500" />}
            <div className="text-sm font-medium">{success || error}</div>
            <button onClick={() => { setSuccess(""); setError(""); }} className="text-stone-500 hover:text-white"><X size={16} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InvestorPortal;
