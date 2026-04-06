import React from "react";
import { Link } from "react-router-dom";
import { Globe, Mail, Phone, MapPin, ArrowUpRight, Shield, Leaf, BarChart3 } from "lucide-react";

const Footer: React.FC = () => {
  return (
    <footer className="bg-stone-900 border-t border-white/5 pt-24 pb-12">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-24">
          {/* Brand Column */}
          <div className="space-y-8">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 gold-gradient flex items-center justify-center text-stone-950 font-serif text-xl font-bold rounded-sm">G</div>
              <div className="flex flex-col">
                <span className="text-xl font-serif tracking-tight text-white">GOODWILL</span>
                <span className="text-[8px] uppercase tracking-[0.4em] text-stone-500 font-bold -mt-1">MINING COMPANY</span>
              </div>
            </Link>
            <p className="text-stone-500 text-sm font-light leading-relaxed">
              A global leader in strategic mineral extraction and logistics, committed to the sustainable energy transition and ethical stewardship of natural resources.
            </p>
            <div className="flex gap-4">
              <div className="p-2 bg-white/5 rounded-full text-stone-500 hover:text-gold transition-all cursor-pointer"><Globe size={16} /></div>
              <div className="p-2 bg-white/5 rounded-full text-stone-500 hover:text-gold transition-all cursor-pointer"><Mail size={16} /></div>
              <div className="p-2 bg-white/5 rounded-full text-stone-500 hover:text-gold transition-all cursor-pointer"><Phone size={16} /></div>
            </div>
          </div>

          {/* Navigation Column */}
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-white font-bold mb-8">Navigation</h4>
            <ul className="space-y-4">
              {["Home", "About", "Services", "Products", "Blog", "Contact"].map((link) => (
                <li key={link}>
                  <Link to={`/${link.toLowerCase() === "home" ? "" : link.toLowerCase()}`} className="text-stone-500 text-sm font-light hover:text-gold transition-all flex items-center gap-2">
                    <ArrowUpRight size={12} className="opacity-0 group-hover:opacity-100 transition-all" /> {link}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Strategic Assets Column */}
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-white font-bold mb-8">Strategic Assets</h4>
            <ul className="space-y-4">
              {["Gold Reserves", "Lithium Extraction", "Copper Logistics", "Silver Portfolio", "Strategic Rare Earths"].map((asset) => (
                <li key={asset} className="text-stone-500 text-sm font-light hover:text-gold transition-all cursor-pointer flex items-center gap-2">
                  <BarChart3 size={12} className="text-gold/30" /> {asset}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-white font-bold mb-8">Global HQ</h4>
            <ul className="space-y-6">
              <li className="flex gap-4">
                <MapPin size={18} className="text-gold shrink-0" />
                <div className="text-stone-500 text-sm font-light leading-relaxed">
                  1200 Avenue of the Americas<br />
                  New York, NY 10036, USA
                </div>
              </li>
              <li className="flex gap-4">
                <Mail size={18} className="text-gold shrink-0" />
                <div className="text-stone-500 text-sm font-light">contact@goodwillmining.com</div>
              </li>
              <li className="flex gap-4">
                <Phone size={18} className="text-gold shrink-0" />
                <div className="text-stone-500 text-sm font-light">+1 (212) 555-0198</div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-[10px] uppercase tracking-widest text-stone-600 font-bold">
            © 2026 GOODWILL MINING COMPANY. ALL RIGHTS RESERVED.
          </div>
          <div className="flex gap-8">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-stone-600 font-bold hover:text-gold transition-all cursor-pointer">
              <Shield size={12} /> Privacy Policy
            </div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-stone-600 font-bold hover:text-gold transition-all cursor-pointer">
              <Leaf size={12} /> ESG Commitment
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
