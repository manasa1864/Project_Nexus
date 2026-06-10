import { useState, useEffect } from 'react';
import { Search, FileText, ExternalLink, Download, GitBranch, BarChart2, Loader } from 'lucide-react';
import { apiGet, apiDelete } from '../../lib/api';

interface Doc {
  id: string; name: string; file_type: string; cluster: string;
  concepts: number; pages: number; uploaded_at: string;
  status: string; has_summary: boolean;
}

const TYPE_COLORS: Record<string, string> = { PDF: '#3B82F6', DOCX: '#22C55E', XLSX: '#F59E0B', PPTX: '#EF4444' };
const CLUSTER_COLORS: Record<string, string> = { 'Machine Learning': '#A855F7', 'Statistics': '#3B82F6', 'Mathematics': '#22C55E', 'Research': '#F59E0B' };

export function DocumentsTab() {
  const [docs, setDocs]                   = useState<Doc[]>([]);
  const [loading, setLoading]             = useState(true);
  const [search, setSearch]               = useState('');
  const [selectedCluster, setSelectedCluster] = useState('All');

  useEffect(() => {
    apiGet<Doc[]>('/documents')
      .then(setDocs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    await apiDelete(`/documents/${id}`);
    setDocs(prev => prev.filter(d => d.id !== id));
  };

  const clusters = ['All', ...Array.from(new Set(docs.map(d => d.cluster)))];
  const filtered = docs.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) &&
    (selectedCluster === 'All' || d.cluster === selectedCluster)
  );

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: '#F5F7FA' }}>Document Library</h2>
          <p className="text-xs" style={{ color: '#CBD5E1', opacity: 0.6 }}>{docs.length} documents • {docs.reduce((a, d) => a + d.concepts, 0)} concepts extracted</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium" style={{ background: 'rgba(59,130,246,0.15)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.25)' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.25)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.15)')}
        >
          <FileText size={15} /> Upload Documents
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Search size={14} style={{ color: '#CBD5E1', opacity: 0.5 }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search documents..."
            className="flex-1 bg-transparent text-sm outline-none" style={{ color: '#F5F7FA' }} />
        </div>
        <div className="flex gap-1.5">
          {clusters.map(c => (
            <button key={c} onClick={() => setSelectedCluster(c)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: selectedCluster === c ? (CLUSTER_COLORS[c] ?? 'rgba(59,130,246,0.2)') + '25' : 'rgba(255,255,255,0.05)',
                color: selectedCluster === c ? (CLUSTER_COLORS[c] ?? '#60A5FA') : '#CBD5E1',
                border: `1px solid ${selectedCluster === c ? (CLUSTER_COLORS[c] ?? '#3B82F6') + '40' : 'rgba(255,255,255,0.08)'}`,
              }}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total Documents', value: docs.length, color: '#3B82F6' },
          { label: 'Concepts Found', value: docs.reduce((a, d) => a + d.concepts, 0), color: '#22C55E' },
          { label: 'Summaries Ready', value: docs.filter(d => d.has_summary).length, color: '#A855F7' },
          { label: 'Total Pages', value: docs.reduce((a, d) => a + d.pages, 0), color: '#F59E0B' },
        ].map(s => (
          <div key={s.label} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="text-xl font-bold mb-0.5" style={{ color: s.color }}>{s.value}</div>
            <div className="text-[11px]" style={{ color: '#CBD5E1', opacity: 0.6 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
        <table className="w-full">
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              {['Document', 'Type', 'Cluster', 'Concepts', 'Pages', 'Date', 'Status', 'Actions'].map(col => (
                <th key={col} className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-widest" style={{ color: '#CBD5E1', opacity: 0.45 }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="px-4 py-10 text-center">
                <div className="flex items-center justify-center gap-2" style={{ color: '#CBD5E1', opacity: 0.5 }}>
                  <Loader size={14} className="animate-spin" /> Loading documents…
                </div>
              </td></tr>
            ) : filtered.map((doc, i) => (
              <tr key={doc.id}
                className="transition-colors"
                style={{ borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.025)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: (TYPE_COLORS[doc.file_type] ?? '#CBD5E1') + '18' }}>
                      <FileText size={14} style={{ color: TYPE_COLORS[doc.file_type] ?? '#CBD5E1' }} />
                    </div>
                    <span className="text-sm font-medium" style={{ color: '#F5F7FA' }}>{doc.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: (TYPE_COLORS[doc.file_type] ?? '#CBD5E1') + '18', color: TYPE_COLORS[doc.file_type] ?? '#CBD5E1' }}>
                    {doc.file_type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: (CLUSTER_COLORS[doc.cluster] ?? '#CBD5E1') + '18', color: CLUSTER_COLORS[doc.cluster] ?? '#CBD5E1' }}>
                    {doc.cluster}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold" style={{ color: '#22C55E' }}>{doc.concepts}</span>
                    <div className="h-1 w-12 rounded-full overflow-hidden" style={{ background: 'rgba(34,197,94,0.15)' }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.min((doc.concepts / 15) * 100, 100)}%`, background: '#22C55E' }} />
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm" style={{ color: '#CBD5E1' }}>{doc.pages}</td>
                <td className="px-4 py-3 text-xs" style={{ color: '#CBD5E1', opacity: 0.5 }}>{doc.uploaded_at}</td>
                <td className="px-4 py-3">
                  <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: doc.status === 'analyzed' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', color: doc.status === 'analyzed' ? '#10B981' : '#F59E0B', border: `1px solid ${doc.status === 'analyzed' ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.25)'}` }}>
                    {doc.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <ActionBtn icon={<ExternalLink size={12} />} label="Open" />
                    <ActionBtn icon={<Download size={12} />} label="Download" />
                    <ActionBtn icon={<GitBranch size={12} />} label="Graph" />
                    {doc.has_summary && <ActionBtn icon={<BarChart2 size={12} />} label="Summary" color="#A855F7" />}
                    <ActionBtn icon={<span style={{ fontSize: 11 }}>✕</span>} label="Delete" color="#EF4444" onClick={() => handleDelete(doc.id)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <FileText size={32} style={{ color: '#CBD5E1', opacity: 0.3 }} />
            <p className="text-sm mt-3" style={{ color: '#CBD5E1', opacity: 0.4 }}>No documents found</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ActionBtn({ icon, label, color = '#CBD5E1', onClick }: { icon: React.ReactNode; label: string; color?: string; onClick?: () => void }) {
  return (
    <button
      title={label}
      onClick={onClick}
      className="p-1.5 rounded-lg transition-all"
      style={{ color, opacity: 0.6 }}
      onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
      onMouseLeave={e => { e.currentTarget.style.opacity = '0.6'; e.currentTarget.style.background = 'transparent'; }}
    >
      {icon}
    </button>
  );
}
