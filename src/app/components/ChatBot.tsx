import { useState, useRef, useEffect } from 'react';
import { X, Send, Sparkles, FileText, Minimize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { SelectedNodeInfo } from './KnowledgeGraph';
import { apiPost } from '../../lib/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: { doc: string; page: number }[];
  concepts?: string[];
}

const NODE_COLORS: Record<string, string> = {
  document:     '#3B82F6',
  concept:      '#22C55E',
  cluster:      '#A855F7',
  learningPath: '#F59E0B',
};

const SESSION_ID = crypto.randomUUID();

const WELCOME: Message = {
  id: '0',
  role: 'assistant',
  content: "Hello! I'm your Project Nexus AI assistant. Ask me anything about your uploaded documents.\n\nTip: click any node in the graph, then hit \"Ask about this\" for instant context-aware answers.",
};

interface Props {
  selectedNode?: SelectedNodeInfo | null;
}

export function ChatBot({ selectedNode }: Props) {
  const [isOpen, setIsOpen]     = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput]       = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef           = useRef<HTMLDivElement>(null);
  const inputRef                 = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (selectedNode && isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [selectedNode, isOpen]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isTyping) return;
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: text }]);
    setInput('');
    setIsTyping(true);

    try {
      const data = await apiPost<{ message: Omit<Message, 'id'>; session_id: string }>('/chat', {
        message: text,
        session_id: SESSION_ID,
        node_context: selectedNode ? { label: selectedNode.label, type: selectedNode.type } : null,
      });
      setMessages(prev => [...prev, { ...data.message, id: (Date.now() + 1).toString() }]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Something went wrong reaching the server. Make sure the backend is running.',
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const askAbout = (node: SelectedNodeInfo) => {
    const typeLabel = node.type === 'cluster' ? 'domain' : node.type === 'concept' ? 'concept' : node.type === 'document' ? 'document' : 'learning path topic';
    sendMessage(`Explain the ${typeLabel}: ${node.label}`);
  };

  const nodeColor = selectedNode ? (NODE_COLORS[selectedNode.type] ?? '#A855F7') : '#A855F7';

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl"
            style={{ background: 'linear-gradient(135deg, #A855F7, #7C3AED)', boxShadow: '0 0 24px rgba(168,85,247,0.5)' }}
            whileHover={{ scale: 1.1, boxShadow: '0 0 36px rgba(168,85,247,0.7)' }}
            whileTap={{ scale: 0.95 }}
          >
            <Sparkles size={22} color="white" />
            {selectedNode && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-[#0B1020]"
                style={{ background: nodeColor }}
              />
            )}
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed bottom-6 right-6 z-50 flex flex-col rounded-2xl overflow-hidden shadow-2xl"
            style={{ width: '380px', height: '540px', background: 'rgba(17,24,39,0.96)', border: '1px solid rgba(168,85,247,0.25)', backdropFilter: 'blur(20px)', fontFamily: 'Inter, sans-serif' }}
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 flex-shrink-0" style={{ background: 'rgba(168,85,247,0.12)', borderBottom: '1px solid rgba(168,85,247,0.2)' }}>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #A855F7, #7C3AED)' }}>
                <Sparkles size={16} color="white" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold" style={{ color: '#F5F7FA' }}>Nexus AI</div>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#22C55E' }} />
                  <span className="text-[11px]" style={{ color: '#CBD5E1', opacity: 0.6 }}>Document Intelligence Active</span>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg" style={{ color: '#CBD5E1', opacity: 0.5 }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '0.5')}
              >
                <X size={16} />
              </button>
            </div>

            {/* Node context banner */}
            <AnimatePresence>
              {selectedNode && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="flex-shrink-0 overflow-hidden">
                  <div className="mx-3 mt-2.5 rounded-xl px-3 py-2 flex items-center gap-2.5" style={{ background: `${nodeColor}14`, border: `1px solid ${nodeColor}30` }}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: nodeColor, boxShadow: `0 0 6px ${nodeColor}` }} />
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px]" style={{ color: '#CBD5E1', opacity: 0.7 }}>Graph context: </span>
                      <span className="text-[11px] font-semibold" style={{ color: '#F5F7FA' }}>{selectedNode.label}</span>
                    </div>
                    <button onClick={() => askAbout(selectedNode)} disabled={isTyping}
                      className="flex-shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-all disabled:opacity-40"
                      style={{ background: `${nodeColor}22`, color: nodeColor, border: `1px solid ${nodeColor}40` }}
                      onMouseEnter={e => !isTyping && (e.currentTarget.style.background = `${nodeColor}38`)}
                      onMouseLeave={e => (e.currentTarget.style.background = `${nodeColor}22`)}
                    >
                      Ask about this →
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="flex flex-col gap-2 max-w-[88%]">
                      <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs leading-relaxed" style={{ background: 'rgba(255,255,255,0.06)', color: '#F5F7FA', border: '1px solid rgba(255,255,255,0.08)' }}>
                        {msg.content.split('\n').map((line, i, arr) => (
                          <span key={i}>{line.replace(/\*\*(.*?)\*\*/g, '$1')}{i < arr.length - 1 && <br />}</span>
                        ))}
                      </div>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="rounded-xl p-2.5" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.15)' }}>
                          <div className="text-[10px] font-semibold mb-1.5 uppercase tracking-widest" style={{ color: '#60A5FA' }}>Sources Used</div>
                          {msg.sources.map(s => (
                            <div key={s.doc + s.page} className="flex items-center gap-1.5 mb-1 last:mb-0">
                              <FileText size={10} style={{ color: '#3B82F6' }} />
                              <span className="text-[11px]" style={{ color: '#CBD5E1' }}>{s.doc}</span>
                              <span className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.5 }}>p.{s.page}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {msg.concepts && msg.concepts.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {msg.concepts.map(c => (
                            <span key={c} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(34,197,94,0.12)', color: '#4ADE80', border: '1px solid rgba(34,197,94,0.2)' }}>{c}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {msg.role === 'user' && (
                    <div className="rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-xs max-w-[80%]" style={{ background: 'rgba(59,130,246,0.2)', color: '#F5F7FA', border: '1px solid rgba(59,130,246,0.3)' }}>
                      {msg.content}
                    </div>
                  )}
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    {[0, 0.2, 0.4].map(delay => (
                      <motion.div key={delay} className="w-1.5 h-1.5 rounded-full" style={{ background: '#A855F7' }}
                        animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
                        transition={{ duration: 0.9, repeat: Infinity, delay }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="px-3 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                  placeholder={selectedNode ? `Ask about ${selectedNode.label}…` : 'Ask about your documents…'}
                  className="flex-1 bg-transparent text-xs outline-none"
                  style={{ color: '#F5F7FA' }}
                />
                <button onClick={() => sendMessage(input)} disabled={!input.trim() || isTyping}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all disabled:opacity-40"
                  style={{ background: 'rgba(168,85,247,0.4)' }}
                  onMouseEnter={e => input.trim() && (e.currentTarget.style.background = 'rgba(168,85,247,0.7)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.4)')}
                >
                  <Send size={13} color="#F5F7FA" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
