import React, { useState } from 'react';
import geminiService from '../services/geminiService';

/* CropReportCard
   Gemini-only agronomic health snapshot + action grading
   - Collects minimal agronomic context
   - Returns structured report card (sections with dash bullets)
*/

const initialState = {
  crop: '',
  growthStage: '',
  region: '',
  recentWeatherSummary: '',
  soilDescription: '',
  pestPressure: '',
  nutrientPractices: '',
  irrigationPractices: '',
  locale: 'en'
};

const fieldClasses = 'w-full rounded-lg bg-emerald-950/40 border border-emerald-700/40 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-300/30 outline-none px-3 py-2 text-emerald-50 placeholder:text-emerald-300/30 text-sm transition';

export default function CropReportCard(){
  const [form, setForm] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setReport('');
    try {
      const res = await geminiService.generateCropReportCard(form);
      if(res.success){
        setReport(res.report);
      } else {
        setError(res.error || 'Failed to generate report');
      }
    } catch(err){
      setError(err.message || 'Error generating report');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm(initialState);
    setReport('');
    setError('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Crop *</label>
          <input name="crop" required value={form.crop} onChange={handleChange} placeholder="e.g. wheat" className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Growth Stage *</label>
          <input name="growthStage" required value={form.growthStage} onChange={handleChange} placeholder="tillering / flowering..." className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Region / Location</label>
          <input name="region" value={form.region} onChange={handleChange} placeholder="state / district / climate" className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Recent Weather</label>
          <input name="recentWeatherSummary" value={form.recentWeatherSummary} onChange={handleChange} placeholder="rainy last week, 32C highs..." className={fieldClasses} />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-xs font-medium text-emerald-200/80">Soil Description</label>
          <input name="soilDescription" value={form.soilDescription} onChange={handleChange} placeholder="loamy, slightly alkaline, moderate organic matter" className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Pest / Disease Pressure</label>
          <input name="pestPressure" value={form.pestPressure} onChange={handleChange} placeholder="mild aphids, some leaf spots" className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Nutrient Practices</label>
          <input name="nutrientPractices" value={form.nutrientPractices} onChange={handleChange} placeholder="basal NPK done, no topdress yet" className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Irrigation Practices</label>
          <input name="irrigationPractices" value={form.irrigationPractices} onChange={handleChange} placeholder="flooded 7 days ago" className={fieldClasses} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-emerald-200/80">Language</label>
          <select name="locale" value={form.locale} onChange={handleChange} className={fieldClasses}>
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="pt">Português</option>
            <option value="bn">বাংলা</option>
            <option value="ur">اردو</option>
            <option value="ar">العربية</option>
            <option value="sw">Swahili</option>
            <option value="zh">中文</option>
          </select>
        </div>
        <div className="md:col-span-2 flex gap-3 pt-2 flex-wrap">
          <button disabled={loading} type="submit" className="px-5 py-2.5 rounded-lg bg-emerald-300 text-emerald-950 font-medium hover:bg-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed transition">
            {loading ? 'Generating…' : 'Generate Report'}
          </button>
          <button onClick={reset} type="button" className="px-5 py-2.5 rounded-lg border border-emerald-600/50 text-emerald-200 hover:bg-emerald-800/60 transition">Reset</button>
        </div>
      </form>

      {error && (
        <div className="text-red-300 text-sm bg-red-900/30 border border-red-600/30 rounded-lg p-3">{error}</div>
      )}

      {report && (
        <div className="relative">
          <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-br from-emerald-400/20 to-teal-500/10 blur-sm" />
          <div className="relative rounded-xl border border-emerald-600/40 bg-emerald-950/40 p-5 space-y-3 text-emerald-100/90 text-sm whitespace-pre-wrap leading-relaxed">
            {report}
          </div>
        </div>
      )}
    </div>
  );
}
