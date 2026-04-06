import React from "react";
import { motion } from "motion/react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { usePrices } from "../lib/usePrices";

const MarketTicker: React.FC = () => {
  const prices = usePrices();

  if (!prices) return null;

  return (
    <div className="bg-stone-900 border-b border-white/5 py-2 overflow-hidden whitespace-nowrap">
      <motion.div
        animate={{ x: [0, -1000] }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        className="inline-flex gap-12 px-12"
      >
        {Object.entries(prices).map(([name, data]) => (
          <div key={name} className="flex items-center gap-2 text-xs font-medium">
            <span className="text-stone-400 uppercase tracking-widest">{name}</span>
            <span className="text-white">${data.price.toLocaleString()}</span>
            <span className={data.change >= 0 ? "text-green-500 flex items-center" : "text-red-500 flex items-center"}>
              {data.change >= 0 ? <TrendingUp size={12} className="mr-1" /> : <TrendingDown size={12} className="mr-1" />}
              {Math.abs(data.change)}%
            </span>
          </div>
        ))}
        {/* Duplicate for seamless loop */}
        {Object.entries(prices).map(([name, data]) => (
          <div key={`${name}-dup`} className="flex items-center gap-2 text-xs font-medium">
            <span className="text-stone-400 uppercase tracking-widest">{name}</span>
            <span className="text-white">${data.price.toLocaleString()}</span>
            <span className={data.change >= 0 ? "text-green-500 flex items-center" : "text-red-500 flex items-center"}>
              {data.change >= 0 ? <TrendingUp size={12} className="mr-1" /> : <TrendingDown size={12} className="mr-1" />}
              {Math.abs(data.change)}%
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  );
};

export default MarketTicker;
