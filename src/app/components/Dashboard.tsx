import { useState, useCallback, useEffect, useRef } from 'react';
import { Search, Upload, RefreshCw, Zap, Network, Sparkles, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { Sidebar } from './Sidebar';
import type { GraphSession } from './Sidebar';
import { KnowledgeGraph } from './KnowledgeGraph';
import { RightPanel } from './RightPanel';
import { ChatBot } from './ChatBot';
import { UploadZone } from './UploadZone';
import { DocumentsTab } from './DocumentsTab';
import { SummariesTab } from './SummariesTab';
import type { SelectedNodeInfo } from './KnowledgeGraph';
import { apiGet, apiPost, apiPatch, apiDelete } from '../../lib/api';

type Tab = 'graph' | 'documents' | 'summaries' | 'ai' | 'settings';

interface Props {
  onLogout: () => void;
  userEmail?: string;
  userName?: string;
}

interface Stats { documents: number; concepts: number; clusters: number; }



function GraphFilters({
  filters,
  onToggle,
}: {
  filters: Record<string, boolean>;
  onToggle: (key: string) => void;
}) {
  const items = [
    { key: 'documents', label: 'Documents',    color: '#3B82F6' },
    { key: 'concepts',  label: 'Concepts',     color: '#22C55E' },
    { key: 'clusters',  label: 'Clusters',     color: '#A855F7' },
    { key: 'paths',     label: 'Learning Path', color: '#F59E0B' },
  ];
  return (
    <div className="flex items-center gap-1.5">
      {items.map(item => (
        <button
          key={item.key}
          onClick={() => onToggle(item.key)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all"
          style={{
            background: filters[item.key] ? item.color + '1E' : 'rgba(255,255,255,0.04)',
            color: filters[item.key] ? item.color : '#CBD5E1',
            border: `1px solid ${filters[item.key] ? item.color + '38' : 'rgba(255,255,255,0.07)'}`,
            opacity: filters[item.key] ? 1 : 0.55,
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: item.color }} />
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function Dashboard({ onLogout, userEmail = '', userName = '' }: Props) {
  const [activeTab,      setActiveTab]      = useState<Tab>('graph');
  const [selectedNode,   setSelectedNode]   = useState<SelectedNodeInfo | null>(null);
  const [showUpload,     setShowUpload]     = useState(false);
  const [filters,        setFilters]        = useState({ documents: true, concepts: true, clusters: true, paths: true });
  const [graphs,         setGraphs]         = useState<GraphSession[]>([]);
  const [activeGraphId,  setActiveGraphId]  = useState<string>('');
  const [graphKey,       setGraphKey]       = useState(0);
  const [stats,          setStats]          = useState<Stats>({ documents: 0, concepts: 0, clusters: 0 });

  useEffect(() => {
    apiGet<Stats>('/documents/stats').then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    apiGet<GraphSession[]>('/graphs')
      .then(data => {
        setGraphs(data);
        if (data.length > 0) setActiveGraphId(data[0].id);
      })
      .catch(console.error);
  }, []);

  const toggleFilter = (key: string) => setFilters(prev => ({ ...prev, [key]: !prev[key] }));

  const handleNewGraph = useCallback(async () => {
    const newGraph = await apiPost<GraphSession>('/graphs', { name: 'New Graph', group: 'Today' });
    setGraphs(prev => [newGraph, ...prev]);
    setActiveGraphId(newGraph.id);
    setActiveTab('graph');
    setSelectedNode(null);
    setGraphKey(k => k + 1);
  }, []);

  const handleSelectGraph = useCallback((id: string) => {
    setActiveGraphId(id);
    setSelectedNode(null);
    setGraphKey(k => k + 1);
  }, []);

  const handleRenameGraph = useCallback(async (id: string, name: string) => {
    await apiPatch(`/graphs/${id}`, { name });
    setGraphs(prev => prev.map(g => g.id === id ? { ...g, name } : g));
  }, []);

  const handleDeleteGraph = useCallback(async (id: string) => {
    await apiDelete(`/graphs/${id}`);
    setGraphs(prev => {
      const next = prev.filter(g => g.id !== id);
      if (id === activeGraphId && next.length > 0) {
        setActiveGraphId(next[0].id);
        setGraphKey(k => k + 1);
      }
      return next;
    });
  }, [activeGraphId]);

  const activeGraph = graphs.find(g => g.id === activeGraphId);

  /* ── Tab content ── */
  const renderContent = () => {
    if (activeTab === 'documents') {
      return (
        <div className="flex-1 overflow-hidden p-6">
          <DocumentsTab />
        </div>
      );
    }

    if (activeTab === 'summaries') {
      return (
        <div className="flex-1 overflow-hidden p-6">
          <SummariesTab />
        </div>
      );
    }

    if (activeTab === 'ai') {
      return (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5"
              style={{ background: 'linear-gradient(135deg, #A855F7, #7C3AED)' }}>
              <Sparkles size={36} color="white" />
            </div>
            <h3 className="text-xl font-semibold mb-2" style={{ color: '#F5F7FA' }}>AI Research Assistant</h3>
            <p className="text-sm mb-6" style={{ color: '#CBD5E1', opacity: 0.7 }}>
              Ask questions about your documents. The AI assistant is available via the floating button in the
              bottom-right corner.
            </p>
            <div className="grid grid-cols-2 gap-3 text-left">
              {['What is Random Forest?', 'Explain Neural Networks', 'Compare regression methods', 'Summarize ML.pdf'].map(q => (
                <div
                  key={q}
                  className="p-3 rounded-xl cursor-pointer transition-all text-xs"
                  style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.18)', color: '#CBD5E1' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.14)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.08)')}
                >
                  "{q}"
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'settings') {
      return (
        <div className="flex-1 p-6 max-w-2xl overflow-auto">
          <h2 className="text-lg font-semibold mb-6" style={{ color: '#F5F7FA' }}>Settings</h2>
          {[
            { label: 'Graph Layout',   desc: 'Layout algorithm for knowledge graphs', value: 'Hierarchical' },
            { label: 'Auto-Analysis',  desc: 'Automatically analyse uploaded documents', value: 'Enabled' },
            { label: 'AI Model',       desc: 'Language model for Q&A and summaries', value: 'GPT-4 Turbo' },
            { label: 'Language',       desc: 'Interface and analysis language', value: 'English' },
          ].map(s => (
            <div key={s.label} className="flex items-center justify-between py-4"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div>
                <div className="text-sm font-medium" style={{ color: '#F5F7FA' }}>{s.label}</div>
                <div className="text-xs mt-0.5" style={{ color: '#CBD5E1', opacity: 0.5 }}>{s.desc}</div>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs"
                style={{ background: 'rgba(255,255,255,0.06)', color: '#CBD5E1' }}>
                {s.value} <ChevronDown size={12} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    /* ── Graph tab (default) ── */
    return (
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Graph name strip */}
          {activeGraph && (
            <div
              className="flex items-center gap-2 px-4 py-2 flex-shrink-0"
              style={{ background: 'rgba(17,24,39,0.7)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
            >
              <Network size={13} style={{ color: '#3B82F6' }} />
              <span className="text-xs font-medium" style={{ color: '#F5F7FA' }}>{activeGraph.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full ml-1"
                style={{ background: 'rgba(59,130,246,0.12)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.2)' }}>
                {activeGraph.documents} docs · {activeGraph.concepts} concepts
              </span>
            </div>
          )}

          {/* Controls bar */}
          <div
            className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(17,24,39,0.5)' }}
          >
            <GraphFilters filters={filters} onToggle={toggleFilter} />
            <div className="flex-1" />
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              <Search size={12} style={{ color: '#CBD5E1', opacity: 0.4 }} />
              <input
                placeholder="Search graph..."
                className="bg-transparent text-xs outline-none w-24"
                style={{ color: '#F5F7FA' }}
              />
            </div>
            <button
              onClick={() => setGraphKey(k => k + 1)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all"
              style={{ background: 'rgba(59,130,246,0.12)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.2)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.22)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.12)')}
            >
              <Zap size={12} /> Generate Nexus
            </button>
          </div>

          {/* Upload strip */}
          <div
            className="px-4 py-2 flex-shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(11,16,32,0.5)' }}
          >
            <UploadZone collapsed />
          </div>

          {/* Canvas */}
          <div className="flex-1 overflow-hidden" style={{ background: '#0B1020' }}>
            <KnowledgeGraph
              key={graphKey}
              onNodeSelect={setSelectedNode}
              selectedNodeId={selectedNode?.id}
              graphId={activeGraphId || null}
            />
          </div>
        </div>

        <RightPanel selectedNode={selectedNode} onClose={() => setSelectedNode(null)} onNodeFocus={setSelectedNode} />
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0B1020', fontFamily: 'Inter, sans-serif' }}>
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={onLogout}
        graphs={graphs}
        activeGraphId={activeGraphId}
        onSelectGraph={handleSelectGraph}
        onNewGraph={handleNewGraph}
        onRenameGraph={handleRenameGraph}
        onDeleteGraph={handleDeleteGraph}
        userEmail={userEmail}
        userName={userName}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* ── Top header ── */}
        <div
          className="flex items-center gap-4 px-5 py-3 flex-shrink-0"
          style={{ background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)', height: 60 }}
        >
          <div
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl flex-1 max-w-sm"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <Search size={14} style={{ color: '#CBD5E1', opacity: 0.5 }} />
            <input
              placeholder="Search concepts, documents, clusters..."
              className="bg-transparent text-sm outline-none flex-1"
              style={{ color: '#F5F7FA' }}
            />
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUpload(v => !v)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all"
              style={{ background: 'rgba(59,130,246,0.14)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.24)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.24)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.14)')}
            >
              <Upload size={14} /> Upload
            </button>
            <button
              onClick={handleNewGraph}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all"
              style={{ background: 'rgba(168,85,247,0.14)', color: '#C084FC', border: '1px solid rgba(168,85,247,0.24)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.24)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.14)')}
            >
              <Network size={14} /> New Graph
            </button>
            <button
              className="p-2 rounded-xl transition-all"
              style={{ background: 'rgba(255,255,255,0.05)', color: '#CBD5E1' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.09)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
            >
              <RefreshCw size={14} />
            </button>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 ml-2 pl-3" style={{ borderLeft: '1px solid rgba(255,255,255,0.08)' }}>
            {[
              { label: 'Documents', value: stats.documents, color: '#3B82F6' },
              { label: 'Concepts',  value: stats.concepts,  color: '#22C55E' },
              { label: 'Clusters',  value: stats.clusters,  color: '#A855F7' },
            ].map(s => (
              <div key={s.label} className="flex flex-col items-center">
                <div className="text-sm font-bold" style={{ color: s.color }}>{s.value}</div>
                <div className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Upload panel */}
        {showUpload && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden px-5 py-4 flex-shrink-0"
            style={{ background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            <UploadZone />
          </motion.div>
        )}

        {/* Main content */}
        <div className="flex flex-1 overflow-hidden">
          {renderContent()}
        </div>
      </div>

      <ChatBot selectedNode={selectedNode} />
    </div>
  );
}
