import React, { useState } from "react";
import { motion } from "motion/react";
import { Mail, Phone, MapPin, Send, MessageSquare, Globe, Shield, Leaf } from "lucide-react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await addDoc(collection(db, "inquiries"), {
        ...formData,
        status: "pending",
        createdAt: serverTimestamp()
      });
      setSuccess(true);
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      console.error("Error sending inquiry:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-6 py-24">
      <div className="text-center mb-24">
        <h1 className="text-6xl md:text-8xl mb-6 italic">Connect</h1>
        <p className="text-stone-400 text-lg max-w-2xl mx-auto font-light tracking-wide leading-relaxed">
          Our global team is ready to assist with your strategic mineral requirements.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-24">
        {/* Contact Info */}
        <div className="space-y-16">
          <div className="space-y-8">
            <h2 className="text-4xl italic">Global HQ</h2>
            <div className="space-y-6">
              <div className="flex gap-6 items-start">
                <div className="p-4 bg-gold/10 rounded-full text-gold shrink-0"><MapPin size={24} /></div>
                <div>
                  <div className="text-xl font-serif text-white mb-2">New York City</div>
                  <div className="text-stone-500 text-sm font-light leading-relaxed">
                    1200 Avenue of the Americas<br />
                    New York, NY 10036, USA
                  </div>
                </div>
              </div>
              <div className="flex gap-6 items-start">
                <div className="p-4 bg-gold/10 rounded-full text-gold shrink-0"><Mail size={24} /></div>
                <div>
                  <div className="text-xl font-serif text-white mb-2">Email Inquiries</div>
                  <div className="text-stone-500 text-sm font-light">contact@goodwillmining.com</div>
                </div>
              </div>
              <div className="flex gap-6 items-start">
                <div className="p-4 bg-gold/10 rounded-full text-gold shrink-0"><Phone size={24} /></div>
                <div>
                  <div className="text-xl font-serif text-white mb-2">Global Support</div>
                  <div className="text-stone-500 text-sm font-light">+1 (212) 555-0198</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <h2 className="text-4xl italic">Strategic Hubs</h2>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <div className="text-xs uppercase tracking-widest text-gold font-bold mb-2">London</div>
                <div className="text-stone-500 text-xs font-light">European Logistics Hub</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-gold font-bold mb-2">Singapore</div>
                <div className="text-stone-500 text-xs font-light">Asia-Pacific Operations</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-gold font-bold mb-2">Perth</div>
                <div className="text-stone-500 text-xs font-light">Extraction Management</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-gold font-bold mb-2">Santiago</div>
                <div className="text-stone-500 text-xs font-light">South American Hub</div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="glass p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 -rotate-45 translate-x-16 -translate-y-16" />
          
          <h2 className="text-4xl italic mb-12">Send Inquiry</h2>
          
          {success ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-24 space-y-6"
            >
              <div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto">
                <Send size={40} />
              </div>
              <h3 className="text-2xl italic">Inquiry Sent</h3>
              <p className="text-stone-500 text-sm font-light max-w-xs mx-auto">
                Thank you for your interest. A strategic advisor will contact you within 24 hours.
              </p>
              <button onClick={() => setSuccess(false)} className="text-gold text-xs font-bold uppercase tracking-widest">Send Another</button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Full Name</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-white/5 border-b border-white/10 p-3 text-white focus:border-gold outline-none transition-all font-light"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Email Address</label>
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-white/5 border-b border-white/10 p-3 text-white focus:border-gold outline-none transition-all font-light"
                    placeholder="john@example.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Subject</label>
                <input
                  required
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full bg-white/5 border-b border-white/10 p-3 text-white focus:border-gold outline-none transition-all font-light"
                  placeholder="Strategic Partnership"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Message</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full bg-white/5 border-b border-white/10 p-3 text-white focus:border-gold outline-none transition-all font-light resize-none"
                  placeholder="How can we assist you?"
                />
              </div>
              <button
                disabled={loading}
                className="btn-gold w-full flex items-center justify-center gap-3 text-xs tracking-widest font-bold uppercase"
              >
                {loading ? "Sending..." : (
                  <>
                    Send Inquiry <Send size={14} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
