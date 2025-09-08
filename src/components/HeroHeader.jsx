import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

/* Hero / Header Section inspired by provided layout
   Focus: Quick access to farm data (weather, market prices, soil, advisory)
*/

const HeroHeader = () => {
  const navigate = useNavigate();
  const EN = 'Smarter decisions for every acre';
  const HI = 'हर एक खेत के लिए समझदार फैसले';
  const [showHindi, setShowHindi] = useState(false);
  useEffect(() => {
    const interval = setInterval(() => {
      setShowHindi(prev => !prev);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="relative pt-36 pb-28 md:pt-40 md:pb-40">
      {/* Decorative gradients */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 w-[38rem] h-[38rem] bg-emerald-600/20 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[42rem] h-[42rem] bg-lime-400/10 rounded-full blur-[180px]" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="font-heading pt-0 text-4xl md:text-6xl tracking-tight text-emerald-50 leading-[1.05] relative h-[1.15em] mb-4 md:mb-0">
            <AnimatePresence mode="wait">
              <motion.span
                key={showHindi ? 'hi' : 'en'}
                initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
                className="block"
              >
                {showHindi ? HI : EN}
              </motion.span>
            </AnimatePresence>
          </h1>
          <p className="mt-6 md:mt-8 text-base md:text-lg text-emerald-100/80 leading-relaxed">
            Real-time market prices, hyperlocal weather, soil guidance and community wisdom in one simple dashboard. Built to empower smallholder & commercial farmers alike.
          </p>

          {/* Search / Query bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate('/chatbot');
            }}
            className="mt-8 flex flex-col sm:flex-row gap-3 sm:gap-2 items-stretch justify-center"
          >
            <div className="relative flex-1 min-w-[260px]">
              <input
                type="text"
                placeholder="Ask about crop prices, pests, rainfall..."
                className="w-full rounded-xl bg-emerald-900/60 border border-emerald-700/50 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-300/30 outline-none px-4 py-3 text-emerald-50 placeholder:text-emerald-200/40 transition"
              />
              <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-emerald-300/50">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-300 text-emerald-950 font-medium px-6 py-3 hover:bg-emerald-200 active:bg-emerald-100 shadow-[0_0_0_0_rgba(110,231,183,0.0)] hover:shadow-[0_0_24px_-4px_rgba(110,231,183,0.45)] transition"
            >
              Try Now
            </button>
          </form>

          {/* Secondary CTAs */}
          <div className="mt-6 flex flex-wrap gap-3 justify-center text-xs md:text-sm text-emerald-300/70">
            <span className="inline-flex items-center gap-1 bg-emerald-900/40 border border-emerald-700/40 rounded-full px-3 py-1">🌦️ Live Weather</span>
            <span className="inline-flex items-center gap-1 bg-emerald-900/40 border border-emerald-700/40 rounded-full px-3 py-1">📈 Market Trends</span>
            <span className="inline-flex items-center gap-1 bg-emerald-900/40 border border-emerald-700/40 rounded-full px-3 py-1">🧪 Soil Insights</span>
            <span className="inline-flex items-center gap-1 bg-emerald-900/40 border border-emerald-700/40 rounded-full px-3 py-1">🤝 Community</span>
          </div>
        </div>

        {/* Feature grid (mini) */}
        <div className="mt-24 grid md:grid-cols-4 gap-6 max-w-5xl mx-auto">
          {[
            {
              title: 'Market Prices',
              desc: 'Daily mandi & export rates with multi-year context.',
              icon: (
                <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M3 3v18h18" /><path d="M7 16v-5" /><path d="M12 16V8" /><path d="M17 16v-3" /></svg>
              )
            },
            {
              title: 'Weather',
              desc: '7-day forecast + disease & irrigation indicators.',
              icon: (
                <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M12 2v4" /><path d="M5.2 5.2 8 8" /><path d="M2 12h4" /><path d="M5.2 18.8 8 16" /><path d="M12 18v4" /><path d="M16 8l2.8-2.8" /><path d="M18 12h4" /><path d="M16 16l2.8 2.8" /><circle cx="12" cy="12" r="4" /></svg>
              )
            },
            {
              title: 'Soil Health',
              desc: 'NPK, pH, moisture tracking & smart suggestions.',
              icon: (
                <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></svg>
              )
            },
            {
              title: 'Advisory AI',
              desc: 'Crop-specific pest alerts & best practice tips.',
              icon: (
                <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M12 6v12" /><path d="M6 12h12" /><circle cx="12" cy="12" r="10" /></svg>
              )
            },
          ].map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl p-5 bg-emerald-900/40 border border-emerald-700/40 hover:border-emerald-500/50 transition relative overflow-hidden"
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-br from-emerald-500/10 to-transparent transition" />
              <div className="flex items-center gap-3 mb-3 text-emerald-200">
                <div className="w-10 h-10 rounded-xl bg-emerald-800/60 flex items-center justify-center border border-emerald-600/40 text-emerald-200">
                  {f.icon}
                </div>
                <h3 className="font-heading text-lg tracking-tight text-emerald-50">
                  {f.title}
                </h3>
              </div>
              <p className="text-sm text-emerald-100/70 leading-relaxed">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
};

export default HeroHeader;
