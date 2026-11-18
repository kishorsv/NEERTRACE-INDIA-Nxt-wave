import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useVoice } from '../hooks/useVoice';
import { api } from '../api/client';
import { AssistantConversation, AssistantMessage } from '@neertrace/shared';
import { LanguageSelector } from '../components/LanguageSelector';

export const AssistantPage: React.FC = () => {
  const { currentLanguage, currentLanguageMeta, t, isRTL } = useLanguage();
  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  const [currentConvId, setCurrentConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Voice STT & TTS
  const { isListening, isSpeaking, startListening, stopListening, speak, stopSpeaking } = useVoice(
    (finalTranscript) => {
      setInputText(finalTranscript);
      handleSend(finalTranscript);
    }
  );

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
    loadSuggestions();
  }, [currentLanguage]);

  const loadConversations = async () => {
    try {
      const res = await api.assistant.getConversations();
      setConversations(res.data);
      if (res.data.length > 0 && !currentConvId) {
        loadConversation(res.data[0].id);
      }
    } catch (e) {
      console.warn('Failed to load conversations:', e);
    }
  };

  const loadSuggestions = async () => {
    try {
      const res = await api.assistant.getSuggestions(currentLanguage);
      setSuggestions(res.data);
    } catch (e) {}
  };

  const loadConversation = async (id: string) => {
    setIsLoading(true);
    setCurrentConvId(id);
    try {
      const res = await api.assistant.getConversation(id);
      setMessages(res.data.messages);
    } catch (e) {
      console.warn('Failed to load conversation details:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewConversation = () => {
    setCurrentConvId(undefined);
    setMessages([
      {
        id: 'new-intro',
        conversationId: 'fresh',
        role: 'assistant',
        content: `👋 ${t('landing.tagline')}\n\n${t('assistant.askAboutWater')}`,
        createdAt: new Date().toISOString()
      }
    ]);
    loadSuggestions();
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.assistant.deleteConversation(id);
      setConversations(prev => prev.filter(c => c.id !== id));
      if (currentConvId === id) {
        handleNewConversation();
      }
    } catch (e) {
      console.warn('Delete failed:', e);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    setInputText('');
    setIsLoading(true);

    const tempUserMsg: AssistantMessage = {
      id: `temp-${Date.now()}`,
      conversationId: currentConvId || 'pending',
      role: 'user',
      content: text,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await api.assistant.sendMessage({
        message: text,
        conversationId: currentConvId,
        language: currentLanguage
      });

      setCurrentConvId(res.data.conversation.id);
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempUserMsg.id),
        res.data.userMessage,
        res.data.assistantMessage
      ]);

      if (res.data.assistantMessage.suggestedQuestions) {
        setSuggestions(res.data.assistantMessage.suggestedQuestions);
      }

      // Refresh conversations list
      loadConversations();
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          conversationId: currentConvId || 'err',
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
    } catch (e) {}
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="min-h-[calc(100vh-64px)] bg-slate-950 text-slate-100 flex flex-col md:flex-row"
    >
      {/* Sidebar: Past Inquiries */}
      <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/60 flex flex-col p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">💧</span>
            <div>
              <h2 className="font-bold text-sm text-white">{t('assistant.title')}</h2>
              <span className="text-[10px] text-cyan-400 font-mono">Mysuru Pilot</span>
            </div>
          </div>
          <LanguageSelector compact />
        </div>

        <button
          onClick={handleNewConversation}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs shadow-lg shadow-cyan-600/20 transition cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>{t('assistant.newChat')}</span>
        </button>

        {/* Conversations History */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 py-1">
            {t('assistant.conversations')}
          </div>
          {conversations.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400 px-4">
              {t('assistant.noConversations')}
            </div>
          ) : (
            conversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => loadConversation(conv.id)}
                className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition ${
                  currentConvId === conv.id
                    ? 'bg-cyan-500/15 border border-cyan-500/30 text-white font-medium'
                    : 'hover:bg-slate-800/80 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-slate-400">💬</span>
                  <span className="truncate">{conv.title || 'Water Query'}</span>
                </div>
                <button
                  onClick={(e) => handleDeleteConversation(conv.id, e)}
                  title="Delete Conversation"
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pilot Footnote */}
        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
          <div className="font-semibold text-slate-200">Mysuru Municipal Grid</div>
          <p>Covering Wards 1 to 15 with automated spatial clustering and restoration verification.</p>
        </div>
      </div>

      {/* Main Chat Panel */}
      <div className="flex-1 flex flex-col h-[calc(100vh-64px)] overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-3.5 border-b border-slate-800 bg-slate-900/40 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-white flex items-center gap-2">
              <span>{t('assistant.title')}</span>
              <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                Online • {currentLanguageMeta.name} ({currentLanguageMeta.nativeName})
              </span>
            </h1>
            <p className="text-xs text-slate-400">{t('assistant.subtitle')}</p>
          </div>

          <div className="flex items-center gap-3">
            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs animate-pulse"
              >
                <span>⏹️</span>
                <span>{t('assistant.stopSpeaking')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] md:max-w-[70%] rounded-2xl p-4 shadow-md leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-cyan-600 text-white rounded-br-none'
                    : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-wrap text-sm font-sans">{msg.content}</div>

                {/* Ground References / Citations */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1">
                      <span>📍</span> {t('assistant.citations')}:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {msg.citations.map((c: any, idx: number) => {
                        const isObj = typeof c === 'object';
                        const name = isObj ? c.name : c;
                        const score = isObj ? c.reliabilityScore : null;
                        const status = isObj ? c.status : null;
                        return (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-slate-100 truncate pr-2">{name}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {status && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                                  status === 'OPERATIONAL' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                                }`}>
                                  {status}
                                </span>
                              )}
                              {score !== null && (
                                <span className="font-bold text-cyan-300">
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

              {/* Action Buttons for AI message */}
              {msg.role === 'assistant' && msg.id !== 'new-intro' && (
                <div className="flex items-center gap-3 mt-1.5 px-2 text-xs text-slate-400">
                  <button
                    onClick={() => isSpeaking ? stopSpeaking() : speak(msg.content)}
                    className="flex items-center gap-1 hover:text-cyan-300 transition"
                  >
                    <span>{isSpeaking ? '⏹️' : '🔊'}</span>
                    <span>{isSpeaking ? t('assistant.stopSpeaking') : t('assistant.speak')}</span>
                  </button>

                  <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
                    <button
                      onClick={() => handleFeedback(msg.id, 'UP')}
                      className={`hover:text-emerald-400 ${msg.feedback === 'UP' ? 'text-emerald-400 font-bold' : ''}`}
                      title="Accurate Answer"
                    >
                      👍 Accurate
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, 'DOWN')}
                      className={`hover:text-rose-400 ${msg.feedback === 'DOWN' ? 'text-rose-400 font-bold' : ''}`}
                      title="Needs Improvement"
                    >
                      👎 Needs Work
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-slate-400 text-xs py-3">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              <span>Analyzing Mysuru water grid telemetry & incident logs...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Queries Chips */}
        {suggestions.length > 0 && (
          <div className="px-6 py-2.5 bg-slate-900/60 border-t border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
              💡 {t('assistant.suggestedQueries')}:
            </span>
            {suggestions.map((query, i) => (
              <button
                key={i}
                onClick={() => handleSend(query)}
                className="text-xs whitespace-nowrap px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700/80 hover:border-cyan-500/60 text-slate-200 hover:text-white transition cursor-pointer"
              >
                {query}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 bg-slate-900 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-3"
          >
            {/* Voice Mic Button */}
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-3 rounded-xl transition cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-500/30'
                  : 'bg-slate-800 text-slate-300 hover:text-cyan-300 hover:bg-slate-700'
              }`}
              title={isListening ? t('voice.stopListening') : t('voice.startListening')}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 02-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isListening ? t('voice.listeningNow') : t('assistant.inputPlaceholder')}
              disabled={isLoading}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition shadow-inner"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-sm disabled:opacity-40 disabled:cursor-not-allowed transition shadow-lg shadow-cyan-600/20 cursor-pointer flex items-center gap-1.5"
            >
              <span>{t('assistant.send')}</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </form>

          {/* Safety Disclaimer Footer */}
          <div className="mt-2 text-[11px] text-slate-400 text-center">
            {t('assistant.safetyDisclaimer')}
          </div>
        </div>
      </div>
    </div>
  );
};
