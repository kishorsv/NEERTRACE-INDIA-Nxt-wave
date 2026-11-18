import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { useVoice } from '../hooks/useVoice';
import { api } from '../api/client';
import { AssistantMessage } from '@neertrace/shared';
import { CINEMATIC_EASE } from './motion/MotionPrimitives';

interface AssistantChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AssistantChatModal: React.FC<AssistantChatModalProps> = ({ isOpen, onClose }) => {
  const { currentLanguage, t, isRTL } = useLanguage();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Voice STT & TTS
  const { isListening, isSpeaking, startListening, stopListening, speak, stopSpeaking } = useVoice(
    (finalTranscript) => {
      setInputText(finalTranscript);
      handleSend(finalTranscript);
    }
  );

  // Load language suggestions on open or language switch
  useEffect(() => {
    if (isOpen) {
      api.assistant.getSuggestions(currentLanguage)
        .then(res => setSuggestions(res.data))
        .catch(() => {});
    }
  }, [isOpen, currentLanguage]);

  // Initial welcome message if chat is empty
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: 'welcome-msg',
          conversationId: 'initial',
          role: 'assistant',
          content: t('landing.heroSubtitle') + '\n\n' + t('assistant.askAboutWater'),
          createdAt: new Date().toISOString()
        }
      ]);
    }
  }, [isOpen, currentLanguage, t]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    setInputText('');
    setIsLoading(true);

    // Optimistically add user message
    const tempUserMsg: AssistantMessage = {
      id: `temp-${Date.now()}`,
      conversationId: conversationId || 'new',
      role: 'user',
      content: text,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await api.assistant.sendMessage({
        message: text,
        conversationId,
        language: currentLanguage
      });

      setConversationId(res.data.conversation.id);
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempUserMsg.id),
        res.data.userMessage,
        res.data.assistantMessage
      ]);

      if (res.data.assistantMessage.suggestedQuestions) {
        setSuggestions(res.data.assistantMessage.suggestedQuestions);
      }
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          conversationId: conversationId || 'err',
          role: 'assistant',
          content: `⚠️ Failed to get AI response: ${err.message || 'Please check connection.'}`,
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedback = async (msgId: string, feedback: 'UP' | 'DOWN') => {
    try {
      await api.assistant.sendFeedback(msgId, feedback);
      setMessages(prev =>
        prev.map(m => (m.id === msgId ? { ...m, feedback } : m))
      );
    } catch (e) {
      console.warn('Feedback failed:', e);
    }
  };

  const handleNewChat = () => {
    setConversationId(undefined);
    setMessages([]);
    api.assistant.getSuggestions(currentLanguage).then(res => setSuggestions(res.data));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="assistant-modal"
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ duration: 0.25, ease: CINEMATIC_EASE }}
          dir={isRTL ? 'rtl' : 'ltr'}
          className="fixed bottom-24 right-4 sm:right-6 w-[94vw] sm:w-[440px] h-[600px] max-h-[85vh] rounded-2xl bg-[#071A2B]/95 backdrop-blur-xl border border-[#00D6C9]/30 shadow-2xl shadow-black/60 flex flex-col z-50 overflow-hidden"
        >
      {/* Header */}
      <div className="px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>{t('assistant.title')}</span>
              <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded border border-cyan-500/30">
                Mysuru Pilot
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Ground-truth verified water advisory</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* New Chat */}
          <button
            onClick={handleNewChat}
            title={t('assistant.newChat')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>

          {/* Full Screen Page Link */}
          <Link
            to="/assistant"
            onClick={onClose}
            title="Open Dedicated Full-Screen Assistant"
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </Link>

          {/* Close */}
          <button
            onClick={onClose}
            aria-label="Close Assistant"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="px-3 py-1 bg-amber-500/10 border-b border-amber-500/20 text-[10px] text-amber-300 flex items-center justify-between">
        <span>🛡️ Grounded in Mysuru Municipal Records</span>
        <span className="text-slate-400">Strict AI Safety</span>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl p-3.5 shadow-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-cyan-600 text-white rounded-br-none'
                  : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-bl-none'
              }`}
            >
              <div className="whitespace-pre-wrap font-sans">{msg.content}</div>

              {/* Citations / Water Point Ground References */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-700/80 space-y-1.5">
                  <div className="text-[10px] font-semibold text-cyan-300 flex items-center gap-1">
                    <span>📍</span> {t('assistant.citations')}:
                  </div>
                  <div className="space-y-1">
                    {msg.citations.map((c: any, idx: number) => {
                      const isObj = typeof c === 'object';
                      const name = isObj ? c.name : c;
                      const score = isObj ? c.reliabilityScore : null;
                      const status = isObj ? c.status : null;
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-1.5 rounded bg-slate-900/70 border border-slate-700/50 text-[11px]"
                        >
                          <span className="font-medium text-slate-100 truncate max-w-[200px]">{name}</span>
                          <div className="flex items-center gap-1.5">
                            {status && (
                              <span className={`text-[9px] px-1 rounded ${
                                status === 'OPERATIONAL' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                              }`}>
                                {status}
                              </span>
                            )}
                            {score !== null && (
                              <span className="text-[10px] font-bold text-cyan-300">
                                {score}/100
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Message Actions (TTS speak & Feedback for Assistant messages) */}
            {msg.role === 'assistant' && msg.id !== 'welcome-msg' && (
              <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-slate-400">
                <button
                  onClick={() => isSpeaking ? stopSpeaking() : speak(msg.content)}
                  className="flex items-center gap-1 hover:text-cyan-300 transition"
                  title={isSpeaking ? t('voice.stopListening') : t('assistant.speak')}
                >
                  {isSpeaking ? (
                    <span className="text-amber-400">⏹️ {t('assistant.stopSpeaking')}</span>
                  ) : (
                    <span>🔊 {t('assistant.speak')}</span>
                  )}
                </button>

                <div className="flex items-center gap-1 border-l border-slate-700 pl-2">
                  <button
                    onClick={() => handleFeedback(msg.id, 'UP')}
                    className={`hover:text-emerald-400 ${msg.feedback === 'UP' ? 'text-emerald-400 font-bold' : ''}`}
                    title="Accurate Answer"
                  >
                    👍
                  </button>
                  <button
                    onClick={() => handleFeedback(msg.id, 'DOWN')}
                    className={`hover:text-rose-400 ${msg.feedback === 'DOWN' ? 'text-rose-400 font-bold' : ''}`}
                    title="Needs Improvement"
                  >
                    👎
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>Analyzing Mysuru water records...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions Chips */}
      {suggestions.length > 0 && (
        <div className="px-3 py-2 bg-slate-950/70 border-t border-slate-800/80 overflow-x-auto flex gap-1.5 no-scrollbar">
          {suggestions.map((query, i) => (
            <button
              key={i}
              onClick={() => handleSend(query)}
              className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700/80 hover:border-cyan-500/60 hover:text-cyan-200 text-slate-300 transition"
            >
              {query}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <div className="p-3 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          {/* Voice Mic Input */}
          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            className={`p-2 rounded-xl transition ${
              isListening
                ? 'bg-rose-600 text-white animate-pulse ring-2 ring-rose-400'
                : 'bg-slate-800 text-slate-300 hover:text-cyan-300 hover:bg-slate-700'
            }`}
            title={isListening ? t('voice.stopListening') : t('voice.startListening')}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 02-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={isListening ? t('voice.listeningNow') : t('assistant.inputPlaceholder')}
            disabled={isLoading}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="p-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
            title={t('assistant.send')}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </form>
      </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
