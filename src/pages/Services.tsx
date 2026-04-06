import React from "react";
import { motion } from "motion/react";
import { Zap, Shield, Globe, BarChart3, Leaf, ArrowRight } from "lucide-react";

const Services: React.FC = () => {
  const services = [
    {
      title: "Strategic Extraction",
      desc: "Advanced mining techniques for high-demand minerals like Lithium, Gold, and Copper.",
      icon: Zap,
      features: ["Precision Drilling", "Automated Excavation", "Resource Optimization"]
    },
    {
      title: "Global Logistics",
      desc: "End-to-end supply chain management for mineral transport across 4 continents.",
      icon: Globe,
      features: ["Secure Shipping", "Customs Compliance", "Real-Time Tracking"]
    },
    {
      title: "Sustainable Processing",
      desc: "Eco-friendly mineral processing facilities with 85% water recycling rates.",
      icon: Leaf,
      features: ["Low-Emission Refining", "Waste Management", "Energy Recovery"]
    },
    {
      title: "Asset Management",
      desc: "Tier-1 asset-backed investment opportunities for institutional and private investors.",
      icon: Shield,
      features: ["Portfolio Diversification", "Risk Mitigation", "Transparent Audits"]
    },
    {
      title: "Market Intelligence",
      desc: "Real-time commodity price tracking and predictive analytics for mineral markets.",
      icon: BarChart3,
      features: ["Price Forecasting", "Supply Analysis", "Demand Modeling"]
    }
  ];

  return (
    <div className="container mx-auto px-6 py-24">
      <div className="text-center mb-24">
        <h1 className="text-6xl md:text-8xl mb-6 italic">Our Services</h1>
        <p className="text-stone-400 text-lg max-w-2xl mx-auto font-light tracking-wide leading-relaxed">
          Comprehensive solutions for the global mineral economy, from extraction to investment.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
        {services.map((service, i) => (
          <motion.div
            key={i}
            whileHover={{ y: -10 }}
            className="glass p-10 flex flex-col h-full"
          >
            <div className="p-4 bg-gold/10 rounded-full text-gold w-fit mb-8">
              <service.icon size={32} />
            </div>
            <h3 className="text-3xl mb-4 italic">{service.title}</h3>
            <p className="text-stone-500 text-sm font-light leading-relaxed mb-8 flex-grow">
              {service.desc}
            </p>
            <ul className="space-y-3 mb-10">
              {service.features.map((feature, j) => (
                <li key={j} className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-stone-400">
                  <div className="w-1 h-1 bg-gold rounded-full" /> {feature}
                </li>
              ))}
            </ul>
            <button className="text-gold flex items-center gap-2 hover:gap-4 transition-all uppercase tracking-widest text-xs font-bold">
              Learn More <ArrowRight size={14} />
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Services;
