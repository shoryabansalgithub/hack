import React, { useState } from 'react';
import geminiService from '../services/geminiService';

/* CropYieldTool
   Collects minimal agronomic inputs and requests Gemini yield projection.
*/

const CropYieldTool = () => {
  const [crop, setCrop] = useState('wheat');
  const [area, setArea] = useState('1');
  const [stage, setStage] = useState('vegetative');
  const [sowingDate, setSowingDate] = useState('');
  const [weatherSummary, setWeatherSummary] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [projection, setProjection] = useState('');
  const [error, setError] = useState('');

  const generate = async () => {
    setLoading(true); setError(''); setProjection('');
    try {
      const params = {
        crop,
        areaHa: parseFloat(area)||1,
        growthStage: stage,
        sowingDate,
        recentWeatherSummary: weatherSummary,
        managementNotes: notes,
        locale: 'en'
      };
      const res = await geminiService.generateCropYieldProjection(params);
      if (res.success) setProjection(res.projection); else setError(res.error || 'Failed');
    } catch(e){ setError(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-xs text-emerald-300/70">Crop</label>
          <input value={crop} onChange={e=>setCrop(e.target.value)} className="w-full px-3 py-2 bg-emerald-900/40 border border-emerald-600/40 rounded-lg text-sm text-emerald-50" />
        </div>
        <div className="space-y-2">
          <label className="block text-xs text-emerald-300/70">Area (ha)</label>
          <input value={area} onChange={e=>setArea(e.target.value)} className="w-full px-3 py-2 bg-emerald-900/40 border border-emerald-600/40 rounded-lg text-sm text-emerald-50" />
        </div>
        <div className="space-y-2">
          <label className="block text-xs text-emerald-300/70">Growth Stage</label>
          <select value={stage} onChange={e=>setStage(e.target.value)} className="w-full px-3 py-2 bg-emerald-900/40 border border-emerald-600/40 rounded-lg text-sm text-emerald-50">
            <option value="emergence">Emergence</option>
            <option value="vegetative">Vegetative</option>
            <option value="flowering">Flowering</option>
            <option value="grain_fill">Grain Fill / Fruit Set</option>
            <option value="maturity">Maturity</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="block text-xs text-emerald-300/70">Sowing Date</label>
          <input type="date" value={sowingDate} onChange={e=>setSowingDate(e.target.value)} className="w-full px-3 py-2 bg-emerald-900/40 border border-emerald-600/40 rounded-lg text-sm text-emerald-50" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <label className="block text-xs text-emerald-300/70">Recent Weather Summary (optional)</label>
            <input value={weatherSummary} onChange={e=>setWeatherSummary(e.target.value)} placeholder="e.g. hot week, 12mm rain" className="w-full px-3 py-2 bg-emerald-900/40 border border-emerald-600/40 rounded-lg text-sm text-emerald-50" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <label className="block text-xs text-emerald-300/70">Management Notes (fertilizer, irrigation, stress)</label>
          <textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} className="w-full px-3 py-2 bg-emerald-900/40 border border-emerald-600/40 rounded-lg text-sm text-emerald-50 resize-none" />
        </div>
      </div>
      <button onClick={generate} disabled={loading} className="px-5 py-2.5 rounded-xl bg-emerald-300 text-emerald-900 font-medium hover:bg-emerald-200 disabled:opacity-50 text-sm">{loading?'Generating...':'Generate Projection'}</button>
      {error && <div className="text-red-400 text-sm">{error}</div>}
      {projection && <div className="mt-4 p-4 rounded-2xl bg-emerald-900/50 border border-emerald-600/40 whitespace-pre-wrap text-sm leading-relaxed text-emerald-100">{projection}</div>}
      <p className="text-[10px] text-emerald-300/60">Advisory is model-based estimation, not a guarantee.</p>
    </div>
  );
};

export default CropYieldTool;
