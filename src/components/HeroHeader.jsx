import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import WeatherPredictor from './WeatherPredictor';
import CropYieldTool from './CropYieldTool';
import CropReportCard from './CropReportCard';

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

  const [activeCard, setActiveCard] = useState(null);

  const featureCards = [
    {
      key: 'weather',
      title: 'Weather Predictor',
      desc: '7-day hyperlocal forecast with risk flags for disease & irrigation.',
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M12 2v4" /><path d="M5.2 5.2 8 8" /><path d="M2 12h4" /><path d="M5.2 18.8 8 16" /><path d="M12 18v4" /><path d="M16 8l2.8-2.8" /><path d="M18 12h4" /><path d="M16 16l2.8 2.8" /><circle cx="12" cy="12" r="4" /></svg>
      ),
      overlay: {
        heading: 'Weather Predictor',
        body: [
          'Hyperlocal 7-day forecast (temperature, humidity, rainfall).',
          'Disease pressure index generated from humidity + leaf wetness patterns.',
          'Irrigation timing suggestions based on evapotranspiration estimates.',
          'Early warning alerts for heat stress, frost risk & fungal outbreak windows.'
        ]
      }
    },
    {
      key: 'yield',
      title: 'Crop Yield',
      desc: 'Projected yield using growth stage + weather & management factors.',
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M3 17h18" /><path d="M6 17V7l6-3 6 3v10" /><path d="M9 17v4" /><path d="M15 17v4" /></svg>
      ),
      overlay: {
        heading: 'Crop Yield Projection',
        body: [
          'Model blends historical yield curves with current season weather anomalies.',
          'Adjusts for planting date, variety, fertilizer timing and stress events.',
          'Shows optimistic / expected / conservative scenarios with confidence band.',
          'Highlights management actions that can still shift yield outcome.'
        ]
      }
    },
    {
      key: 'report',
      title: 'Crop Report Card',
      desc: 'Health snapshot: vigor, nutrient balance, pest pressure & action grade.',
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M8 4h8" /><path d="M9 8h6" /><path d="M10 12h4" /><path d="M5 20h14" /><path d="M6 4v16" /><path d="M18 4v16" /></svg>
      ),
      overlay: {
        heading: 'Crop Report Card',
        body: [
          'Aggregates field observations, image analysis and sensor inputs.',
          'Scores: Nutrients, Water, Pest Risk, Growth Stage Alignment, Overall Health.',
          'Generates prioritized action list ranked by impact & urgency.',
          'Tracks improvement week-over-week with simple grading (A–E).'        
        ]
      }
    }
  ];

  const openCard = (key) => setActiveCard(key);
  const closeCard = () => setActiveCard(null);

  const activeData = featureCards.find(f => f.key === activeCard);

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

        {/* New Feature grid */}
        <div className="mt-24 grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {featureCards.map(f => (
            <button
              key={f.key}
              onClick={() => openCard(f.key)}
              onKeyDown={(e)=>{ if(e.key==='Enter') openCard(f.key); }}
              className="group text-left rounded-2xl p-5 bg-emerald-900/40 border border-emerald-700/40 hover:border-emerald-500/60 transition relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/40"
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
              <span className="mt-4 inline-block text-xs text-emerald-300/60 group-hover:text-emerald-200 transition">Expand →</span>
            </button>
          ))}
        </div>

        {/* Overlay for active card */}
        <AnimatePresence>
          {activeData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] backdrop-blur-md bg-emerald-950/70 flex items-stretch sm:items-center justify-center p-0 sm:p-4"
            >
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y:0, opacity:1 }}
                exit={{ y:40, opacity:0 }}
                transition={{ type:'spring', stiffness:120, damping:20 }}
                className="relative w-full h-full sm:h-auto sm:max-h-[90vh] max-w-[100vw] sm:max-w-3xl bg-emerald-900/70 border border-emerald-600/40 rounded-none sm:rounded-3xl shadow-xl flex flex-col overflow-hidden"
              >
                {/* Sticky Header */}
                <div className="sticky top-0 z-10 backdrop-blur-md bg-emerald-900/80 px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-emerald-600/30">
                  <button
                    onClick={closeCard}
                    aria-label="Close"
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 w-9 h-9 rounded-full bg-emerald-800/60 hover:bg-emerald-700/70 border border-emerald-600/40 flex items-center justify-center text-emerald-200"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M6 18 18 6M6 6l12 12" /></svg>
                  </button>
                  <h2 className="pr-14 font-heading text-2xl sm:text-3xl md:text-4xl text-emerald-50 tracking-tight flex items-center gap-3">
                    <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-800/60 border border-emerald-600/40 flex items-center justify-center text-emerald-200">{activeData.icon}</span>
                    {activeData.overlay.heading}
                  </h2>
                </div>
                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-5 sm:px-8 pt-4 pb-36 sm:pb-6 scroll-smooth custom-scrollbar text-emerald-100/80 text-sm md:text-base leading-relaxed [scrollbar-width:thin]">
                  <div className="space-y-4">
                    {activeCard === 'weather' && <WeatherPredictor />}
                    {activeCard === 'yield' && <CropYieldTool />}
                    {activeCard === 'report' && <CropReportCard />}
                  </div>
                </div>
                {/* Footer Actions */}
                <div className="sticky bottom-0 z-10 bg-gradient-to-t from-emerald-900/90 via-emerald-900/80 to-transparent px-6 sm:px-8 pb-5 pt-4 border-t border-emerald-600/30 flex flex-wrap gap-3">
                  <button
                    onClick={() => { closeCard(); navigate('/chatbot'); }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-300 text-emerald-950 font-medium hover:bg-emerald-200 transition shadow"
                  >
                    Open Chatbot
                  </button>
                  <button
                    onClick={closeCard}
                    className="px-5 py-2.5 rounded-xl border border-emerald-600/50 text-emerald-200 hover:bg-emerald-800/60 transition"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

export default HeroHeader;
