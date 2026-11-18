import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { SUPPORTED_LANGUAGES, SupportedLanguageCode } from '@neertrace/shared';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

export const LanguageSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { currentLanguage, setLanguage, currentLanguageMeta } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const popularLanguages = SUPPORTED_LANGUAGES.filter(l => l.isPopular);
  const filteredLanguages = SUPPORTED_LANGUAGES.filter(l =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    l.nativeName.toLowerCase().includes(search.toLowerCase()) ||
    l.code.toLowerCase().includes(search.toLowerCase())
  );

  const indianLanguages = filteredLanguages.filter(l => l.isIndian);
  const internationalLanguages = filteredLanguages.filter(l => !l.isIndian);

  const handleSelect = (code: SupportedLanguageCode) => {
    setLanguage(code);
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Select language"
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-sm font-medium transition shadow-sm ${
          compact ? 'text-xs px-2 py-1' : ''
        }`}
      >
        <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
        </svg>
        <span className="font-semibold text-cyan-300">{currentLanguageMeta.nativeName}</span>
        {!compact && (
          <span className="text-xs text-slate-400 hidden sm:inline">({currentLanguageMeta.name})</span>
        )}
        {currentLanguageMeta.direction === 'rtl' && (
          <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1 rounded font-mono">RTL</span>
        )}
        <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
            className="absolute right-0 mt-2 w-80 max-h-[460px] overflow-hidden rounded-xl bg-[#071A2B]/95 backdrop-blur-xl border border-[#00D6C9]/25 shadow-2xl z-50 flex flex-col"
          >
          {/* Search Bar */}
          <div className="p-3 border-b border-slate-800 bg-slate-950/60 sticky top-0 z-10">
            <div className="relative">
              <input
                type="text"
                placeholder="Search language / ಭಾಷೆ ಹುಡುಕಿ..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                autoFocus
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-200"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto p-2 space-y-3 text-xs">
            {/* Popular Languages Section */}
            {!search && (
              <div>
                <div className="px-2 py-1 text-[11px] font-semibold tracking-wider uppercase text-cyan-400 flex items-center gap-1">
                  <span>★</span> Popular in Karnataka & India
                </div>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  {popularLanguages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => handleSelect(lang.code)}
                      className={`flex flex-col text-left px-2.5 py-1.5 rounded-md transition ${
                        currentLanguage === lang.code
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                          : 'hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <span className="font-bold text-sm text-white">{lang.nativeName}</span>
                      <span className="text-[10px] text-slate-400">{lang.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Indian Languages (23 Official Options) */}
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold tracking-wider uppercase text-emerald-400 flex items-center justify-between">
                <span>Indian Regional Languages ({indianLanguages.length})</span>
                <span className="text-[10px] text-slate-500">23 Official</span>
              </div>
              <div className="space-y-0.5 mt-1">
                {indianLanguages.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => handleSelect(lang.code)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                      currentLanguage === lang.code
                        ? 'bg-cyan-500/20 text-cyan-200 font-semibold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{lang.nativeName}</span>
                      <span className="text-slate-400 text-[11px]">({lang.name})</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {lang.direction === 'rtl' && (
                        <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded">RTL</span>
                      )}
                      {lang.code === 'kn' && (
                        <span className="text-[9px] bg-blue-500/20 text-blue-300 px-1 rounded">Pilot</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* International Languages */}
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold tracking-wider uppercase text-purple-400 flex items-center justify-between">
                <span>International Languages ({internationalLanguages.length})</span>
              </div>
              <div className="space-y-0.5 mt-1">
                {internationalLanguages.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => handleSelect(lang.code)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition ${
                      currentLanguage === lang.code
                        ? 'bg-cyan-500/20 text-cyan-200 font-semibold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{lang.nativeName}</span>
                      <span className="text-slate-400 text-[11px]">({lang.name})</span>
                    </div>
                    {lang.direction === 'rtl' && (
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded">RTL</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
