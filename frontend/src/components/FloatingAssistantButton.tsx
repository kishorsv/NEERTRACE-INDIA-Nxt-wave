import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

interface FloatingAssistantButtonProps {
  onClick: () => void;
  isOpen: boolean;
}

export const FloatingAssistantButton: React.FC<FloatingAssistantButtonProps> = ({ onClick, isOpen }) => {
  const { t } = useLanguage();

  return (
    <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
      {/* Tooltip badge */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 12, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.94 }}
            transition={{ duration: 0.25, ease: CINEMATIC_EASE }}
            className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#071A2B]/90 border border-[#00D6C9]/35 text-xs font-medium text-[#29C9FF] shadow-xl backdrop-blur-md"
          >
            <span className="w-2 h-2 rounded-full bg-[#00D6C9] animate-ping" />
            <span>{t('assistant.title')}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main floating button */}
      <motion.button
        onClick={onClick}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        aria-label="Toggle NEERTRACE AI Assistant"
        className={`relative group w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-colors duration-300 ${
          isOpen
            ? 'bg-[#FF665C] text-white shadow-rose-900/40'
            : 'bg-gradient-to-tr from-[#00D6C9] via-[#29C9FF] to-[#1479D5] text-[#040F1A] shadow-[#00D6C9]/35 ring-2 ring-[#00D6C9]/45'
        }`}
      >
        {!isOpen && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#00D6C9]/50 animate-liquid-pulse pointer-events-none"
          />
        )}
        <motion.div
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ duration: 0.25, ease: CINEMATIC_EASE }}
          className="relative flex items-center justify-center"
        >
          {isOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <div className="relative flex items-center justify-center">
              <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
              <span className="absolute -top-1 -right-1 text-xs">✨</span>
            </div>
          )}
        </motion.div>
      </motion.button>
    </div>
  );
};
