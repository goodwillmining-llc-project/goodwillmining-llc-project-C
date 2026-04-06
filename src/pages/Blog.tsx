import React from "react";
import { motion } from "motion/react";
import { Calendar, User, ArrowRight, BarChart3, Globe, Shield, Leaf } from "lucide-react";
import { formatDate } from "../lib/utils";

const Blog: React.FC = () => {
  const posts = [
    {
      title: "The Future of Lithium Extraction",
      excerpt: "Exploring the latest advancements in spodumene concentrate processing and its impact on the EV market.",
      date: "2026-03-15",
      author: "Dr. Sarah Miller",
      category: "Innovation",
      img: "https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&q=80&w=800"
    },
    {
      title: "ESG in Modern Mining Operations",
      excerpt: "How Goodwill Mining is leading the industry in sustainable practices and land restoration.",
      date: "2026-03-10",
      author: "James Wilson",
      category: "Sustainability",
      img: "https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&q=80&w=800"
    },
    {
      title: "Gold as a Strategic Reserve in 2026",
      excerpt: "Analyzing the role of physical gold reserves in a volatile global economy and the rise of digital-backed assets.",
      date: "2026-03-05",
      author: "Elena Rodriguez",
      category: "Market Analysis",
      img: "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=800"
    }
  ];

  return (
    <div className="container mx-auto px-6 py-24">
      <div className="text-center mb-24">
        <h1 className="text-6xl md:text-8xl mb-6 italic">Insights</h1>
        <p className="text-stone-400 text-lg max-w-2xl mx-auto font-light tracking-wide leading-relaxed">
          Expert analysis on the global mineral economy, sustainability, and the future of mining.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
        {posts.map((post, i) => (
          <motion.div
            key={i}
            whileHover={{ y: -10 }}
            className="glass flex flex-col overflow-hidden"
          >
            <div className="h-64 overflow-hidden relative">
              <img src={post.img} alt={post.title} className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
              <div className="absolute top-4 left-4 px-3 py-1 bg-gold text-stone-950 text-[10px] font-bold uppercase tracking-widest rounded-sm">
                {post.category}
              </div>
            </div>
            <div className="p-10 flex flex-col flex-grow">
              <div className="flex items-center gap-4 text-[10px] uppercase tracking-widest text-stone-500 font-bold mb-6">
                <div className="flex items-center gap-1"><Calendar size={12} /> {formatDate(post.date)}</div>
                <div className="flex items-center gap-1"><User size={12} /> {post.author}</div>
              </div>
              <h3 className="text-2xl mb-4 italic leading-tight">{post.title}</h3>
              <p className="text-stone-500 text-sm font-light leading-relaxed mb-8 flex-grow">
                {post.excerpt}
              </p>
              <button className="text-gold flex items-center gap-2 hover:gap-4 transition-all uppercase tracking-widest text-xs font-bold">
                Read Article <ArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Blog;
