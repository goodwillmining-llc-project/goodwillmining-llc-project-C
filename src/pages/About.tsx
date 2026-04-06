import React from "react";
import { motion } from "motion/react";
import { Globe, Users, Leaf, Shield, ArrowRight, BarChart3, Zap } from "lucide-react";

const About: React.FC = () => {
  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative h-[60vh] flex items-center justify-center overflow-hidden">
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
            <h1 className="text-6xl md:text-8xl mb-6 italic">Our Legacy</h1>
            <p className="text-stone-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 font-light tracking-wide leading-relaxed">
              A global leader in strategic mineral extraction and logistics, committed to the sustainable energy transition.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-32 container mx-auto px-6 grid md:grid-cols-2 gap-24 items-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-6xl mb-8 italic">The Story</h2>
          <p className="text-stone-400 font-light leading-relaxed mb-12">
            Founded in 1988, Goodwill Mining has grown from a regional operation to a global powerhouse. Our mission is to provide the critical minerals needed for the next generation of technology and infrastructure, while maintaining the highest ethical and environmental standards.
          </p>
          <div className="grid grid-cols-2 gap-8">
            <div className="flex gap-4">
              <Globe className="text-gold shrink-0" />
              <div>
                <div className="text-xl font-serif text-white">12+</div>
                <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Global Operations</div>
              </div>
            </div>
            <div className="flex gap-4">
              <Users className="text-gold shrink-0" />
              <div>
                <div className="text-xl font-serif text-white">8,500</div>
                <div className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Employees</div>
              </div>
            </div>
          </div>
        </motion.div>
        
        <div className="relative">
          <div className="aspect-square glass p-12 flex flex-col justify-center items-center text-center">
            <Shield size={80} className="text-gold/20 mb-8" />
            <h3 className="text-3xl mb-4 italic">Global Stewardship</h3>
            <p className="text-stone-500 font-light text-sm mb-8">
              Operating with the highest ethical standards in 12 countries across 4 continents.
            </p>
          </div>
          <div className="absolute -top-4 -right-4 w-24 h-24 border-t border-r border-gold/30" />
          <div className="absolute -bottom-4 -left-4 w-24 h-24 border-b border-l border-gold/30" />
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
            </div>
            <div className="absolute -top-4 -right-4 w-24 h-24 border-t border-r border-gold/30" />
            <div className="absolute -bottom-4 -left-4 w-24 h-24 border-b border-l border-gold/30" />
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
