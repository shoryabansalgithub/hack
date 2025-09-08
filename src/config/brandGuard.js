// Simple runtime brand guard to surface leftover legacy names in console
import { BRAND_NAME } from './branding.js';

const LEGACY_NAMES = ['AgniQuery', 'AgriQuery'];

export function runBrandGuard() {
  try {
    const bodyText = document.body.innerText || '';
    const found = LEGACY_NAMES.filter(n => bodyText.includes(n));
    if (found.length) {
      console.warn('[BrandGuard] Legacy brand strings detected on page:', found.join(', '), '→ Replace with', BRAND_NAME);
    }
  } catch (e) {
    // Non-fatal
  }
}

// Auto-run after DOM ready
if (typeof window !== 'undefined') {
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(runBrandGuard, 500);
  } else {
    document.addEventListener('DOMContentLoaded', () => setTimeout(runBrandGuard, 500));
  }
}

export default runBrandGuard;