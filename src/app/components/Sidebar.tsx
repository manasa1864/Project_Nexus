import { useState } from 'react';
import {
  Plus, Network, FileText, BookOpen, Sparkles, Settings,
  LogOut, PanelLeftClose, PanelLeft, MoreHorizontal,
  Pencil, Trash2, Search,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface GraphSession {
  id: string;
  name: string;
  group: 'Today' | 'Yesterday' | 'Last 7 days' | 'Older';
  documents: number;
  concepts: number;
}

type Tab = 'graph' | 'documents' | 'summaries' | 'ai' | 'settings';

interface Props {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onLogout: () => void;
  graphs: GraphSession[];
  activeGraphId: string;
  onSelectGraph: (id: string) => void;
  onNewGraph: () => void;
  onRenameGraph: (id: string, name: string) => void;
  onDeleteGraph: (id: string) => void;
  userEmail?: string;
  userName?: string;
}

const BOTTOM_NAV: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'documents', label: 'Documents', icon: <FileText size={16} /> },
  { id: 'summaries', label: 'Summaries', icon: <BookOpen size={16} /> },
  { id: 'ai', label: 'AI Assistant', icon: <Sparkles size={16} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
];

function GraphRow({
  graph,
  active,
  collapsed,
  onSelect,
  onRename,
  onDelete,
}: {
  graph: GraphSession;
  active: boolean;
  collapsed: boolean;
  onSelect: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState(graph.name);

  const commitRename = () => {
    if (nameInput.trim()) onRename(nameInput.trim());
    else setNameInput(graph.name);
    setRenaming(false);
  };

  if (collapsed) {
    return (
      <button
        onClick={onSelect}
        title={graph.name}
        className="w-9 h-9 rounded-xl flex items-center justify-center mx-auto transition-all"
        style={{
          background: active ? 'rgba(59,130,246,0.2)' : 'transparent',
          border: active ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent',
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
      >
        <Network size={15} style={{ color: active ? '#60A5FA' : '#CBD5E1', opacity: active ? 1 : 0.55 }} />
      </button>
    );
  }

  return (
    <div
      className="relative group rounded-xl transition-all"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setMenuOpen(false); }}
    >
      <button
        onClick={onSelect}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left"
        style={{
          background: active ? 'rgba(59,130,246,0.15)' : hovered ? 'rgba(255,255,255,0.05)' : 'transparent',
          border: active ? '1px solid rgba(59,130,246,0.22)' : '1px solid transparent',
        }}
      >
        <Network
          size={14}
          style={{ color: active ? '#60A5FA' : '#CBD5E1', opacity: active ? 1 : 0.55, flexShrink: 0 }}
        />
        {renaming ? (
          <input
            autoFocus
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onBlur={commitRename}
            onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') { setNameInput(graph.name); setRenaming(false); } }}
            onClick={e => e.stopPropagation()}
            className="flex-1 bg-transparent text-xs outline-none border-b"
            style={{ color: '#F5F7FA', borderColor: 'rgba(59,130,246,0.5)' }}
          />
        ) : (
          <span
            className="flex-1 text-xs font-medium truncate"
            style={{ color: active ? '#F5F7FA' : '#CBD5E1' }}
          >
            {graph.name}
          </span>
        )}

        {(hovered || menuOpen) && !renaming && (
          <button
            onClick={e => { e.stopPropagation(); setMenuOpen(m => !m); }}
            className="p-0.5 rounded-md flex-shrink-0 transition-colors"
            style={{ color: '#CBD5E1', opacity: 0.6 }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '0.6')}
          >
            <MoreHorizontal size={13} />
          </button>
        )}
      </button>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 z-50 rounded-xl overflow-hidden shadow-2xl"
            style={{
              top: '100%',
              marginTop: 4,
              width: 148,
              background: '#151B2E',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <button
              onClick={() => { setRenaming(true); setMenuOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors"
              style={{ color: '#CBD5E1' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <Pencil size={12} /> Rename
            </button>
            <button
              onClick={() => { onDelete(); setMenuOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors"
              style={{ color: '#EF4444' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.08)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <Trash2 size={12} /> Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Sidebar({
  activeTab, onTabChange, onLogout,
  graphs, activeGraphId, onSelectGraph, onNewGraph, onRenameGraph, onDeleteGraph,
  userEmail = '', userName = '',
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const groups = ['Today', 'Yesterday', 'Last 7 days', 'Older'] as const;

  const filtered = graphs.filter(g =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const grouped = groups.map(g => ({
    label: g,
    items: filtered.filter(gr => gr.group === g),
  })).filter(g => g.items.length > 0);

  return (
    <motion.div
      animate={{ width: collapsed ? 60 : 240 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="flex flex-col h-full flex-shrink-0 overflow-hidden"
      style={{ background: '#111827', borderRight: '1px solid rgba(255,255,255,0.06)', fontFamily: 'Inter, sans-serif' }}
    >
      {/* ── Top: logo + toggle ── */}
      <div
        className="flex items-center px-3 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', minHeight: 60 }}
      >
        <AnimatePresence mode="wait">
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-2.5 flex-1 min-w-0"
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #3B82F6, #A855F7)' }}
              >
                <Network size={14} color="white" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold tracking-wide leading-none" style={{ color: '#F5F7FA' }}>
                  PROJECT <span style={{ color: '#3B82F6' }}>NEXUS</span>
                </div>
                <div className="text-[9px] mt-0.5" style={{ color: '#CBD5E1', opacity: 0.4 }}>Knowledge Intelligence</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setCollapsed(c => !c)}
          className="p-1.5 rounded-lg transition-colors flex-shrink-0"
          style={{ color: '#CBD5E1', opacity: 0.5, marginLeft: collapsed ? 'auto' : undefined }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '0.5')}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* ── New Graph button ── */}
      <div className={`px-3 pt-3 pb-2 flex-shrink-0`}>
        <button
          onClick={onNewGraph}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all"
          style={{
            background: 'rgba(59,130,246,0.15)',
            border: '1px solid rgba(59,130,246,0.28)',
            color: '#60A5FA',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(59,130,246,0.25)';
            e.currentTarget.style.boxShadow = '0 0 16px rgba(59,130,246,0.2)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(59,130,246,0.15)';
            e.currentTarget.style.boxShadow = 'none';
          }}
          title="New graph"
        >
          <Plus size={15} strokeWidth={2.5} />
          {!collapsed && <span>New Graph</span>}
        </button>
      </div>

      {/* ── Search (expanded only) ── */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-3 pb-2 flex-shrink-0"
          >
            <div
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              <Search size={11} style={{ color: '#CBD5E1', opacity: 0.35, flexShrink: 0 }} />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search graphs..."
                className="flex-1 bg-transparent text-[11px] outline-none"
                style={{ color: '#F5F7FA' }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Graph list ── */}
      <div className="flex-1 overflow-y-auto px-2 pb-2" style={{ scrollbarWidth: 'none' }}>
        {collapsed ? (
          /* Collapsed: just icon dots */
          <div className="flex flex-col gap-1 pt-1">
            {graphs.map(g => (
              <GraphRow
                key={g.id}
                graph={g}
                active={g.id === activeGraphId}
                collapsed
                onSelect={() => { onSelectGraph(g.id); onTabChange('graph'); }}
                onRename={name => onRenameGraph(g.id, name)}
                onDelete={() => onDeleteGraph(g.id)}
              />
            ))}
          </div>
        ) : (
          /* Expanded: grouped list */
          grouped.length > 0 ? grouped.map(group => (
            <div key={group.label} className="mb-3">
              <div
                className="text-[10px] font-semibold uppercase tracking-widest px-3 mb-1"
                style={{ color: '#CBD5E1', opacity: 0.3 }}
              >
                {group.label}
              </div>
              <div className="flex flex-col gap-0.5">
                {group.items.map(g => (
                  <GraphRow
                    key={g.id}
                    graph={g}
                    active={g.id === activeGraphId}
                    collapsed={false}
                    onSelect={() => { onSelectGraph(g.id); onTabChange('graph'); }}
                    onRename={name => onRenameGraph(g.id, name)}
                    onDelete={() => onDeleteGraph(g.id)}
                  />
                ))}
              </div>
            </div>
          )) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Network size={24} style={{ color: '#CBD5E1', opacity: 0.2 }} />
              <p className="text-[11px] mt-2" style={{ color: '#CBD5E1', opacity: 0.35 }}>
                {searchQuery ? 'No graphs match' : 'No graphs yet'}
              </p>
            </div>
          )
        )}
      </div>

      {/* ── Bottom nav ── */}
      <div
        className="flex flex-col gap-0.5 px-2 pt-2 flex-shrink-0"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        {BOTTOM_NAV.map(item => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              title={item.label}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl w-full text-left transition-all"
              style={{
                background: active ? 'rgba(255,255,255,0.07)' : 'transparent',
                color: active ? '#F5F7FA' : '#CBD5E1',
                justifyContent: collapsed ? 'center' : undefined,
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ opacity: active ? 1 : 0.55, flexShrink: 0 }}>{item.icon}</span>
              {!collapsed && (
                <span className="text-xs font-medium">{item.label}</span>
              )}
              {!collapsed && item.id === 'ai' && (
                <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(168,85,247,0.18)', color: '#C084FC' }}>
                  AI
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── User ── */}
      <div
        className="px-2 py-3 flex-shrink-0"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div
          className="flex items-center gap-2.5 px-2 py-2 rounded-xl"
          style={{ background: 'rgba(255,255,255,0.03)', justifyContent: collapsed ? 'center' : undefined }}
        >
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #3B82F6, #A855F7)', color: 'white' }}
          >
            {(userName || userEmail).charAt(0).toUpperCase() || '?'}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate" style={{ color: '#F5F7FA' }}>{userName || userEmail}</div>
                <div className="text-[10px] truncate" style={{ color: '#CBD5E1', opacity: 0.4 }}>{userEmail}</div>
              </div>
              <button
                onClick={onLogout}
                className="p-1 rounded-lg"
                style={{ color: '#CBD5E1', opacity: 0.45 }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '0.45')}
                title="Sign out"
              >
                <LogOut size={13} />
              </button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
