import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import kisanLogo from '../assets/kisan_mitra_embedded.jpg';
import { BRAND_NAME } from '../config/branding.js';

/*
  Updated Navbar with logo image
  - 1:2:1 grid on large screens
  - Glass effect retained
*/

const navLinks = [];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav
      id="nav-wrapper"
      className="fixed top-0 left-0 w-full z-50 pointer-events-none transition-all duration-300 px-2 lg:px-4 pt-2"
    >
      <div
        className="pointer-events-auto transition-all duration-500 ease-in-out backdrop-blur-md bg-emerald-950/40 border border-white/10 rounded-2xl shadow-lg max-w-7xl mx-auto"
        id="nav-container"
        data-scrolled="false"
      >
        <div
          id="nav-inner"
          className="grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_2fr_1fr] p-4 gap-4 w-full items-center transition-all duration-500 text-emerald-50"
        >
          {/* Logo / Brand (Column 1) */}
          <Link to="/" className="flex items-center gap-2 justify-self-start">
            <img
              src={kisanLogo}
              alt="Kisan Mitra Logo"
              className="h-10 w-10 rounded-md object-cover"
            />
            <span className="font-bold font text-2xl">{BRAND_NAME}</span>
          </Link>

          {/* Desktop links (Column 2) */}
          {navLinks.length > 0 ? (
            <div className="hidden lg:flex items-center gap-8 justify-self-center text-emerald-50 whitespace-nowrap">
              {navLinks.map(({ href, label }) => (
                <a
                  key={label}
                  href={href}
                  className="relative px-2 py-1 rounded-md text-emerald-100/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 hover:bg-white/5 after:absolute after:left-1/2 after:-translate-x-1/2 after:bottom-0 after:h-[2px] after:w-0 after:bg-emerald-200/70 after:rounded-full after:transition-all after:duration-300 hover:after:w-[60%] text-[1.05em] whitespace-nowrap"
                >
                  {label}
                </a>
              ))}
            </div>
          ) : (
             // Empty div to maintain spacing when there are no links
            <div className="hidden lg:block"></div>
          )}


          {/* Right side: auth + toggle (Column 3) */}
          <div className="flex items-center gap-3 justify-self-end">
            <div className="hidden lg:flex items-center">
              <a
                href="/signin"
                className="px-3 py-1 rounded-md border border-white/10 text-emerald-100/90 hover:text-white hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              >
                Sign in
              </a>
              <Link
                to="/chatbot"
                className="ml-2 px-3 py-1 rounded-md text-emerald-950 bg-emerald-200 hover:bg-emerald-100 transition-colors shadow-[0_0_0_0_rgba(255,255,255,0)] hover:shadow-[0_0_24px_0_rgba(16,185,129,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/60 font-medium"
              >
                Try Chatbot
              </Link>
            </div>

            {/* Mobile button */}
            <button
              type="button"
              aria-label="Toggle menu"
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-md border border-white/10 hover:bg-white/10 text-emerald-50"
              onClick={() => setMobileOpen((v) => !v)}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
              >
                {mobileOpen ? (
                  <path d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path d="M3 6h18M3 12h18M3 18h18" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu (No changes needed here) */}
      <div
        id="mobile-menu"
        className={`w-full pointer-events-auto mt-2 transition-all duration-300 ease-in-out transform origin-top lg:hidden ${
          mobileOpen ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
        }`}
      >
        <div className="rounded-2xl backdrop-blur-md bg-emerald-950/40 border border-white/10 shadow-lg text-emerald-50 p-3 mx-2">
          <nav className="flex flex-col gap-2">
            {navLinks.length === 0 && <span className="text-emerald-200/50 text-sm">Navigation</span>}
            <div className="h-px bg-white/10 my-1" />
            <a href="/signin" className="px-2 py-2 rounded-md text-emerald-50/85 hover:text-white hover:bg-white/10 transition-colors">Sign in</a>
            <Link to="/chatbot" className="px-2 py-2 rounded-md bg-emerald-200 text-emerald-950 text-center hover:bg-emerald-100 transition-colors font-medium">Try Chatbot</Link>
          </nav>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
