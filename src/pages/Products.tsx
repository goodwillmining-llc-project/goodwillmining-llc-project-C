import React from "react";
import { motion } from "motion/react";
import { TrendingUp, TrendingDown, BarChart3, Globe, Shield, Leaf } from "lucide-react";
import { formatCurrency } from "../lib/utils";
import { usePrices } from "../lib/usePrices";

const Products: React.FC = () => {
  const prices = usePrices();

  const minerals = [
    {
      name: "Gold",
      desc: "Tier-1 asset-backed reserves with physical storage in secure global vaults.",
      img: "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=800",
      features: ["99.9% Purity", "LBMA Certified", "Physical Delivery Available"]
    },
    {
      name: "Lithium",
      desc: "Powering the EV revolution through high-grade spodumene concentrate extraction.",
      img: "https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&q=80&w=800",
      features: ["Battery Grade", "Sustainable Sourcing", "Global Supply Chain"]
    },
    {
      name: "Copper",
      desc: "Essential for global electrification and renewable energy infrastructure.",
      img: "https://images.unsplash.com/photo-1558484684-2845b64822eb?auto=format&fit=crop&q=80&w=800",
      features: ["High Conductivity", "Recyclable", "Industrial Demand"]
    },
    {
      name: "Silver",
      desc: "Critical for solar panel manufacturing and high-tech electronic components.",
      img: "https://images.unsplash.com/photo-1582266255765-fa5cf1a1d501?auto=format&fit=crop&q=80&w=800",
      features: ["Industrial Grade", "Investment Grade", "Tech-Essential"]
    }
  ];

  return (
    <div className="container mx-auto px-6 py-24">
      <div className="text-center mb-24">
        <h1 className="text-6xl md:text-8xl mb-6 italic">Strategic Assets</h1>
        <p className="text-stone-400 text-lg max-w-2xl mx-auto font-light tracking-wide leading-relaxed">
          Our portfolio focuses on high-demand minerals essential for the global energy transition.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {minerals.map((mineral, i) => {
          const priceData = prices?.[mineral.name?.toLowerCase() || ""];
          return (
            <motion.div
              key={i}
              whileHover={{ y: -10 }}
              className="glass p-10 flex flex-col md:flex-row gap-10"
            >
              <div className="md:w-1/2 relative h-64 overflow-hidden">
                <img src={mineral.img} alt={mineral.name} className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-stone-950/40" />
              </div>
              <div className="md:w-1/2 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-3xl italic">{mineral.name}</h3>
                    {priceData && (
                      <div className="text-right">
                        <div className="text-lg font-serif text-white">{formatCurrency(priceData.price)}</div>
                        <div className={`text-[10px] uppercase tracking-widest font-bold flex items-center justify-end gap-1 ${priceData.change >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {priceData.change >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                          {Math.abs(priceData.change)}%
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="text-stone-500 text-sm font-light leading-relaxed mb-6">
                    {mineral.desc}
                  </p>
                  <ul className="space-y-2 mb-8">
                    {mineral.features.map((feature, j) => (
                      <li key={j} className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-stone-400">
                        <div className="w-1 h-1 bg-gold rounded-full" /> {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                <button className="btn-gold text-xs tracking-widest font-bold uppercase w-full">INVEST IN {mineral.name?.toUpperCase() || "ASSET"}</button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Products;
