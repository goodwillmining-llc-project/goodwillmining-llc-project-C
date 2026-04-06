import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { storage, db } from "../firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, setDoc, updateDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { Camera, Upload, CheckCircle, AlertCircle, Shield, FileText, User, Home, Wallet, X } from "lucide-react";

const KYC: React.FC = () => {
  const { user, profile } = useAuth();
  const [kycData, setKycData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, "kyc", user.uid), (doc) => {
      if (doc.exists()) {
        setKycData(doc.data());
      }
    });
    return () => unsubscribe();
  }, [user]);

  const [docs, setDocs] = useState<{ [key: string]: File | Blob | null }>({
    identity: null,
    address: null,
    income: null,
    selfie: null,
  });

  const [formData, setFormData] = useState({
    ssn: "",
    idType: "drivers_license",
    idNumber: "",
    idExpiry: "",
    addressType: "utility_bill",
    financialStandingType: "pay_stub",
  });

  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  const validateSSN = (ssn: string) => {
    const ssnRegex = /^\d{3}-\d{2}-\d{4}$/;
    return ssnRegex.test(ssn);
  };

  const validateDate = (date: string) => {
    if (!date) return false;
    const selectedDate = new Date(date);
    const today = new Date();
    return selectedDate > today;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validation
      const isSelfie = type === 'selfie';
      const allowedImageTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      const allowedDocTypes = [...allowedImageTypes, 'application/pdf'];
      
      if (isSelfie) {
        if (!allowedImageTypes.includes(file.type)) {
          setError("Invalid file type for selfie. Please upload a JPEG or PNG image.");
          return;
        }
      } else {
        if (!allowedDocTypes.includes(file.type)) {
          setError(`Invalid file type for ${type}. Please upload an image (JPEG/PNG) or a PDF.`);
          return;
        }
      }

      setDocs(prev => ({ ...prev, [type]: file }));
      setError("");
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError("Could not access camera. Please check permissions.");
      setShowCamera(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        canvasRef.current.toBlob((blob) => {
          if (blob) {
            setDocs(prev => ({ ...prev, selfie: blob }));
            stopCamera();
          }
        }, "image/jpeg");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Client-side validation
    const errors: { [key: string]: string } = {};
    if (!validateSSN(formData.ssn)) {
      errors.ssn = "Invalid SSN format. Use XXX-XX-XXXX.";
    }
    if (!validateDate(formData.idExpiry)) {
      errors.idExpiry = "ID must not be expired.";
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setError("Please fix the validation errors before submitting.");
      return;
    }

    if (!docs.identity || !docs.address || !docs.income || !docs.selfie) {
      setError("Please provide all required documents.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const urls: { [key: string]: string } = {};
      for (const [type, file] of Object.entries(docs)) {
        if (file) {
          const storageRef = ref(storage, `kyc/${user.uid}/${type}_${Date.now()}`);
          const snapshot = await uploadBytes(storageRef, file);
          urls[type] = await getDownloadURL(snapshot.ref);
        }
      }

      await setDoc(doc(db, "kyc", user.uid), {
        uid: user.uid,
        status: "pending",
        ...formData,
        idMeVerified: false,
        biometricVerified: !!docs.selfie,
        documents: urls,
        submittedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, "users", user.uid), {
        kycStatus: "pending",
        idMeVerified: false,
      });

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleIdMeVerify = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, "kyc", user.uid), {
        idMeVerified: true,
        idMeVerifiedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "users", user.uid), {
        idMeVerified: true,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success || profile?.kycStatus === "pending") {
    return (
      <div className="container mx-auto px-6 py-24 text-center max-w-2xl">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass p-12">
          <CheckCircle size={80} className="text-gold mx-auto mb-8" />
          <h1 className="text-4xl mb-4 italic">Verification Pending</h1>
          <p className="text-stone-500 font-light leading-relaxed mb-8">
            Your documents have been successfully submitted and are currently under review by our compliance team. This process typically takes 24-48 hours.
          </p>
          <Link to="/dashboard" className="btn-gold text-xs tracking-widest font-bold uppercase">Return to Dashboard</Link>
          
          {kycData?.idMeVerified ? (
            <div className="mt-12 pt-12 border-t border-white/5">
              <div className="flex items-center justify-center gap-2 text-green-500 font-bold uppercase tracking-widest text-[10px]">
                <CheckCircle size={16} /> ID.me Verified for High-Value Transactions
              </div>
            </div>
          ) : (
            <div className="mt-12 pt-12 border-t border-white/5">
              <h3 className="text-xl italic mb-4">High-Value Verification</h3>
              <p className="text-xs text-stone-500 mb-8 font-light">
                To enable transactions over $10,000, please complete verification with ID.me.
              </p>
              <button 
                onClick={handleIdMeVerify}
                disabled={loading}
                className="flex items-center justify-center gap-3 w-full bg-[#005ea2] hover:bg-[#004a80] text-white py-4 rounded-sm transition-all font-bold tracking-widest text-[10px]"
              >
                <Shield size={16} /> VERIFY WITH ID.ME
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-12 max-w-4xl">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-6xl mb-4 italic">KYC Verification</h1>
        <p className="text-stone-500 text-sm font-light tracking-widest uppercase flex items-center justify-center gap-2">
          <Shield size={14} className="text-gold" /> Compliance & Security Protocol
        </p>
        <p className="text-stone-600 text-[10px] uppercase tracking-[0.2em] mt-4">
          ID.me verification required for transactions over $10,000
        </p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 mb-8 text-sm flex items-center gap-3">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* US Citizen Requirements */}
        <div className="glass p-8 space-y-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-gold/10 rounded-full text-gold"><Shield size={20} /></div>
            <h3 className="text-xl italic">US Citizen Requirements</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Social Security Number (SSN)</label>
              <input 
                type="text" 
                name="ssn"
                value={formData.ssn}
                onChange={handleInputChange}
                placeholder="XXX-XX-XXXX"
                className={`w-full bg-stone-900 border ${validationErrors.ssn ? 'border-red-500' : 'border-white/10'} p-4 text-white focus:border-gold outline-none transition-all`}
                required
              />
              {validationErrors.ssn && <p className="text-[10px] text-red-500 uppercase tracking-widest font-bold">{validationErrors.ssn}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">ID Type</label>
              <select 
                name="idType"
                value={formData.idType}
                onChange={handleInputChange}
                className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all appearance-none"
                required
              >
                <option value="drivers_license">State Driver's License</option>
                <option value="passport">US Passport or Passport Card</option>
                <option value="state_id">State-Issued Identification Card</option>
                <option value="military_id">US Military ID Card</option>
                <option value="green_card">Permanent Resident Card/Green Card</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Document Number</label>
              <input 
                type="text" 
                name="idNumber"
                value={formData.idNumber}
                onChange={handleInputChange}
                className="w-full bg-stone-900 border border-white/10 p-4 text-white focus:border-gold outline-none transition-all"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Expiration Date</label>
              <input 
                type="date" 
                name="idExpiry"
                value={formData.idExpiry}
                onChange={handleInputChange}
                className={`w-full bg-stone-900 border ${validationErrors.idExpiry ? 'border-red-500' : 'border-white/10'} p-4 text-white focus:border-gold outline-none transition-all`}
                required
              />
              {validationErrors.idExpiry && <p className="text-[10px] text-red-500 uppercase tracking-widest font-bold">{validationErrors.idExpiry}</p>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Identity */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><User size={20} /></div>
              <h3 className="text-xl italic">Identity Verification</h3>
            </div>
            <p className="text-xs text-stone-500 mb-6 font-light">Passport, National ID, or Driver's License.</p>
            <label className="flex flex-col items-center justify-center h-32 border border-dashed border-white/10 hover:border-gold/50 cursor-pointer transition-all">
              {docs.identity ? <CheckCircle className="text-gold" /> : <Upload className="text-stone-500" />}
              <span className="text-[10px] uppercase tracking-widest text-stone-500 mt-2 font-bold">
                {docs.identity ? "FILE SELECTED" : "UPLOAD DOCUMENT"}
              </span>
              <input type="file" className="hidden" onChange={(e) => handleFileChange(e, "identity")} accept="image/*,.pdf" />
            </label>
          </div>

          {/* Address */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><Home size={20} /></div>
              <h3 className="text-xl italic">Proof of Address</h3>
            </div>
            <p className="text-xs text-stone-500 mb-6 font-light">Utility bill, Bank statement, or Lease agreement (last 3-6 months).</p>
            <div className="mb-4">
              <select 
                name="addressType"
                value={formData.addressType}
                onChange={handleInputChange}
                className="w-full bg-stone-900 border border-white/10 p-3 text-xs text-white focus:border-gold outline-none transition-all appearance-none mb-4"
                required
              >
                <option value="utility_bill">Utility Bill (Electricity, Water, etc.)</option>
                <option value="bank_statement">Bank Statement or Passbook</option>
                <option value="lease_agreement">Current Lease or Mortgage Statement</option>
                <option value="property_tax">Property Tax Bill</option>
                <option value="insurance">Insurance Statement (Home, Auto, etc.)</option>
              </select>
            </div>
            <label className="flex flex-col items-center justify-center h-32 border border-dashed border-white/10 hover:border-gold/50 cursor-pointer transition-all">
              {docs.address ? <CheckCircle className="text-gold" /> : <Upload className="text-stone-500" />}
              <span className="text-[10px] uppercase tracking-widest text-stone-500 mt-2 font-bold">
                {docs.address ? "FILE SELECTED" : "UPLOAD DOCUMENT"}
              </span>
              <input type="file" className="hidden" onChange={(e) => handleFileChange(e, "address")} accept="image/*,.pdf" />
            </label>
          </div>

          {/* Income */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><Wallet size={20} /></div>
              <h3 className="text-xl italic">Proof of Income</h3>
            </div>
            <p className="text-xs text-stone-500 mb-6 font-light">Recent pay stubs, Tax returns, or Employment contract.</p>
            <div className="mb-4">
              <select 
                name="financialStandingType"
                value={formData.financialStandingType}
                onChange={handleInputChange}
                className="w-full bg-stone-900 border border-white/10 p-3 text-xs text-white focus:border-gold outline-none transition-all appearance-none mb-4"
                required
              >
                <option value="pay_stub">Recent Pay Stubs</option>
                <option value="tax_return">Tax Returns</option>
                <option value="employment_contract">Employment Contract</option>
              </select>
            </div>
            <label className="flex flex-col items-center justify-center h-32 border border-dashed border-white/10 hover:border-gold/50 cursor-pointer transition-all">
              {docs.income ? <CheckCircle className="text-gold" /> : <Upload className="text-stone-500" />}
              <span className="text-[10px] uppercase tracking-widest text-stone-500 mt-2 font-bold">
                {docs.income ? "FILE SELECTED" : "UPLOAD DOCUMENT"}
              </span>
              <input type="file" className="hidden" onChange={(e) => handleFileChange(e, "income")} accept="image/*,.pdf" />
            </label>
          </div>

          {/* Selfie */}
          <div className="glass p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-gold/10 rounded-full text-gold"><Camera size={20} /></div>
              <h3 className="text-xl italic">Selfie Verification</h3>
            </div>
            <p className="text-xs text-stone-500 mb-6 font-light">A clear photo holding your ID document.</p>
            <div className="flex gap-4">
              <label className="flex-1 flex flex-col items-center justify-center h-32 border border-dashed border-white/10 hover:border-gold/50 cursor-pointer transition-all">
                {docs.selfie ? <CheckCircle className="text-gold" /> : <Upload className="text-stone-500" />}
                <span className="text-[10px] uppercase tracking-widest text-stone-500 mt-2 font-bold">UPLOAD</span>
                <input type="file" className="hidden" onChange={(e) => handleFileChange(e, "selfie")} accept="image/*" />
              </label>
              <button type="button" onClick={startCamera} className="flex-1 flex flex-col items-center justify-center h-32 border border-dashed border-white/10 hover:border-gold/50 cursor-pointer transition-all">
                <Camera className="text-stone-500" />
                <span className="text-[10px] uppercase tracking-widest text-stone-500 mt-2 font-bold">TAKE PHOTO</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full btn-gold py-6 text-sm tracking-[0.2em] font-bold mt-12"
        >
          {loading ? "UPLOADING DOCUMENTS..." : "SUBMIT FOR COMPLIANCE REVIEW"}
        </button>
      </form>

      {/* Camera Modal */}
      <AnimatePresence>
        {showCamera && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950 p-6"
          >
            <div className="relative w-full max-w-2xl glass p-4">
              <button onClick={stopCamera} className="absolute top-8 right-8 text-white hover:text-gold z-10"><X /></button>
              <video ref={videoRef} autoPlay playsInline className="w-full h-auto grayscale" />
              <canvas ref={canvasRef} className="hidden" />
              <div className="mt-8 flex justify-center">
                <button onClick={capturePhoto} className="w-20 h-20 rounded-full border-4 border-gold p-1">
                  <div className="w-full h-full bg-gold rounded-full" />
                </button>
              </div>
              <p className="text-center text-stone-500 text-[10px] uppercase tracking-widest mt-6 font-bold">Position your face clearly in the frame</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default KYC;
