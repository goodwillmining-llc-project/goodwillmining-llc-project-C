import React from "react";
import { motion } from "motion/react";
import { ArrowRight, Shield, Globe, Zap, Leaf, BarChart3, LayoutDashboard } from "lucide-react";
import { Link } from "react-router-dom";
import AuthSection from "../components/AuthSection";
import { useAuth } from "../context/AuthContext";

const Home: React.FC = () => {
  const { user, profile } = useAuth();
  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&q=80&w=2000"
            alt="Mining Operation"
            className="w-full h-full object-cover opacity-40 grayscale"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-stone-950/20 via-stone-950/60 to-stone-950" />
        </div>

        <div className="container mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <h1 className="text-6xl md:text-8xl lg:text-9xl mb-6 leading-tight">
              Strategic <br />
              <span className="gold-text italic">Resources</span>
            </h1>
            <p className="text-stone-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 font-light tracking-wide leading-relaxed">
              Powering the global energy transition through responsible extraction and innovative mineral logistics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Link to={profile?.role === 'admin' ? '/admin' : '/dashboard'} className="btn-gold flex items-center justify-center gap-2">
                  GO TO DASHBOARD <LayoutDashboard size={18} />
                </Link>
              ) : (
                <button 
                  onClick={() => document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="btn-gold flex items-center justify-center gap-2"
                >
                  GET STARTED <ArrowRight size={18} />
                </button>
              )}
              <Link to="/products" className="btn-outline flex items-center justify-center gap-2">
                VIEW MINERALS <BarChart3 size={18} />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Auth Section - Only show if not logged in */}
      {!user && <AuthSection />}

      {/* Stats Section */}
      <section className="py-24 border-y border-white/5 bg-stone-900/50">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-center">
            {[
              { label: "Global Operations", value: "12+" },
              { label: "Annual Revenue", value: "$4.2B" },
              { label: "Employees", value: "8,500" },
              { label: "Net Zero Goal", value: "2040" },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="text-4xl md:text-5xl font-serif text-gold mb-2">{stat.value}</div>
                <div className="text-xs uppercase tracking-[0.2em] text-stone-500 font-bold">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Strategic Assets Gallery */}
      <section className="py-32 container mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
          <div className="max-w-xl">
            <h2 className="text-4xl md:text-6xl mb-6 italic">Strategic Assets</h2>
            <p className="text-stone-400 font-light leading-relaxed">
              We focus on high-demand minerals essential for the next generation of technology and infrastructure.
            </p>
          </div>
          <Link to="/products" className="text-gold flex items-center gap-2 hover:gap-4 transition-all uppercase tracking-widest text-sm font-bold">
            Explore Portfolio <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { name: "Gold", img: "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=800", desc: "Tier-1 asset-backed reserves." },
            { name: "Lithium", img: "https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&q=80&w=800", desc: "Powering the EV revolution." },
            { name: "Copper", img: "https://images.unsplash.com/photo-1558484684-2845b64822eb?auto=format&fit=crop&q=80&w=800", desc: "Essential for global electrification." },
          ].map((asset, i) => (
            <motion.div
              key={i}
              whileHover={{ y: -10 }}
              className="glass p-4 group cursor-pointer"
            >
              <div className="relative h-80 overflow-hidden mb-6">
                <img src={asset.img} alt={asset.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 scale-110 group-hover:scale-100" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-stone-950/40 group-hover:bg-transparent transition-all" />
              </div>
              <h3 className="text-2xl mb-2">{asset.name}</h3>
              <p className="text-stone-500 text-sm font-light">{asset.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ESG Impact Report Section */}
      <section className="py-32 bg-stone-900/30 border-y border-white/5">
        <div className="container mx-auto px-6 grid md:grid-cols-2 gap-24 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-6xl mb-8 italic">ESG Impact</h2>
            <p className="text-stone-400 font-light leading-relaxed mb-12">
              Sustainability is not just a goal; it's our operational standard. We are committed to land restoration, water recycling, and carbon reduction across all our mining sites.
            </p>
            <div className="grid grid-cols-2 gap-8">
              <div className="flex gap-4">
                <Leaf className="text-gold shrink-0" />
                <div>
                  <div className="text-xl font-serif text-white">85%</div>
                  <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Water Recycled</div>
                </div>
              </div>
              <div className="flex gap-4">
                <Zap className="text-gold shrink-0" />
                <div>
                  <div className="text-xl font-serif text-white">40%</div>
                  <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Renewable Energy</div>
                </div>
              </div>
            </div>
          </motion.div>
          
          <div className="relative">
            <div className="aspect-square glass p-12 flex flex-col justify-center items-center text-center">
              <Globe size={80} className="text-gold/20 mb-8" />
              <h3 className="text-3xl mb-4 italic">Global Stewardship</h3>
              <p className="text-stone-500 font-light text-sm mb-8">
                Operating with the highest ethical standards in 12 countries across 4 continents.
              </p>
              <Link to="/about" className="btn-outline text-xs tracking-widest font-bold">READ OUR MISSION</Link>
            </div>
            <div className="absolute -top-4 -right-4 w-24 h-24 border-t border-r border-gold/30" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 border-b border-l border-gold/30" />
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
