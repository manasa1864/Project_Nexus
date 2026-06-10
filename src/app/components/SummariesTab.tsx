import { useState, useEffect } from 'react';
import { Download, ExternalLink, BookOpen, Loader } from 'lucide-react';
import { motion } from 'motion/react';
import { apiGet } from '../../lib/api';

interface Summary {
  id: string; name: string; original: string;
  cluster: string; cluster_color: string; overview: string;
  key_concepts: string[]; prerequisites: string[]; related_topics: string[];
  pages: number; date: string; quality: number;
}

export function SummariesTab() {
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    apiGet<Summary[]>('/summaries')
      .then(setSummaries)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full gap-2" style={{ color: '#CBD5E1', opacity: 0.5 }}>
        <Loader size={16} className="animate-spin" /> Loading summaries…
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: '#F5F7FA' }}>Generated Summaries</h2>
          <p className="text-xs" style={{ color: '#CBD5E1', opacity: 0.6 }}>{summaries.length} summaries auto-generated from your documents</p>
        </div>
        {summaries.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs" style={{ background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            All summaries up to date
          </div>
        )}
      </div>

      {summaries.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1">
          <BookOpen size={32} style={{ color: '#CBD5E1', opacity: 0.3 }} />
          <p className="text-sm mt-3" style={{ color: '#CBD5E1', opacity: 0.4 }}>No summaries yet — upload and analyse a document to generate one</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 overflow-auto pb-2">
          {summaries.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl p-5 flex flex-col gap-3"
              style={{ background: 'rgba(21,27,46,0.8)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.2)' }}>
                  <BookOpen size={18} style={{ color: '#A855F7' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate" style={{ color: '#F5F7FA' }}>{s.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px]" style={{ color: '#CBD5E1', opacity: 0.5 }}>from {s.original}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: (s.cluster_color || '#A855F7') + '18', color: s.cluster_color || '#A855F7' }}>
                      {s.cluster}
                    </span>
                  </div>
                </div>
                {s.quality != null && (
                  <div className="flex flex-col items-end gap-1">
                    <div className="text-lg font-bold" style={{ color: '#10B981' }}>{s.quality}<span className="text-xs">%</span></div>
                    <div className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.4 }}>quality</div>
                  </div>
                )}
              </div>

              {s.quality != null && (
                <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <div className="h-full rounded-full" style={{ width: `${s.quality}%`, background: 'linear-gradient(90deg, #10B981, #3B82F6)' }} />
                </div>
              )}

              <p className="text-xs leading-relaxed line-clamp-3" style={{ color: '#CBD5E1', opacity: 0.75 }}>{s.overview}</p>

              {s.key_concepts?.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: '#CBD5E1', opacity: 0.35 }}>Key Concepts</div>
                  <div className="flex flex-wrap gap-1">
                    {s.key_concepts.slice(0, 4).map(c => (
                      <span key={c} className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(34,197,94,0.12)', color: '#4ADE80', border: '1px solid rgba(34,197,94,0.2)' }}>{c}</span>
                    ))}
                    {s.key_concepts.length > 4 && <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ color: '#CBD5E1', opacity: 0.5 }}>+{s.key_concepts.length - 4}</span>}
                  </div>
                </div>
              )}

              {s.prerequisites?.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: '#CBD5E1', opacity: 0.35 }}>Prerequisites</div>
                  <div className="flex flex-wrap gap-1">
                    {s.prerequisites.map(p => (
                      <span key={p} className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.2)' }}>{p}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-[10px]" style={{ color: '#CBD5E1', opacity: 0.4 }}>
                {s.pages && <span>{s.pages} pages</span>}
                {s.pages && s.date && <span>•</span>}
                {s.date && <span>{s.date}</span>}
              </div>

              <div className="flex gap-2 pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <button className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all"
                  style={{ background: 'rgba(168,85,247,0.15)', color: '#C084FC', border: '1px solid rgba(168,85,247,0.25)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.25)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.15)')}
                >
                  <ExternalLink size={11} /> Open
                </button>
                <button className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all"
                  style={{ background: 'rgba(255,255,255,0.05)', color: '#CBD5E1', border: '1px solid rgba(255,255,255,0.08)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.09)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                >
                  <Download size={11} /> Download
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
