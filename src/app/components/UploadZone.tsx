import { useState, useRef } from 'react';
import { Upload, FolderOpen, FileText, X, CheckCircle, Loader } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../../lib/supabase';

interface UploadedFile {
  id: string;
  name: string;
  type: string;
  pages: number;
  concepts: number;
  cluster: string;
  status: 'uploading' | 'analyzing' | 'done' | 'error';
  error?: string;
}

const TYPE_COLORS: Record<string, string> = {
  PDF: '#3B82F6',
  DOCX: '#22C55E',
  XLSX: '#F59E0B',
  PPTX: '#EF4444',
};

interface Props {
  collapsed?: boolean;
}

export function UploadZone({ collapsed = false }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateFile = (name: string, patch: Partial<UploadedFile>) =>
    setFiles(prev => prev.map(f => f.name === name ? { ...f, ...patch } : f));

  const uploadFile = async (file: File) => {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token ?? '';

    const form = new FormData();
    form.append('file', file);

    const res = await fetch('http://localhost:8000/documents/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail ?? 'Upload failed');
    }

    return res.json() as Promise<{ id: string; name: string; file_type: string; concepts: number; pages: number; cluster: string; status: string }>;
  };

  const addFiles = (newFiles: File[]) => {
    const added: UploadedFile[] = newFiles.map(f => ({
      id: '',
      name: f.name,
      type: f.name.split('.').pop()?.toUpperCase() ?? 'FILE',
      pages: 0,
      concepts: 0,
      cluster: 'Uploading…',
      status: 'uploading',
    }));
    setFiles(prev => [...prev, ...added]);

    newFiles.forEach(async (file, i) => {
      try {
        const doc = await uploadFile(file);
        updateFile(added[i].name, {
          id: doc.id,
          status: 'analyzing',
          cluster: doc.cluster ?? 'Analyzing…',
          pages: doc.pages ?? 0,
          concepts: doc.concepts ?? 0,
        });
      } catch (err) {
        updateFile(added[i].name, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Upload failed',
        });
      }
    });
  };

  const removeFile = (name: string) => setFiles(prev => prev.filter(f => f.name !== name));

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  if (collapsed) {
    return (
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: 'rgba(59,130,246,0.08)', border: '1px dashed rgba(59,130,246,0.25)' }}>
        <Upload size={14} style={{ color: '#3B82F6' }} />
        <span className="text-xs" style={{ color: '#60A5FA' }}>Drop files here or</span>
        <button onClick={() => fileInputRef.current?.click()} className="text-xs font-semibold underline" style={{ color: '#60A5FA' }}>browse</button>
        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={e => addFiles(Array.from(e.target.files ?? []))} />
        <div className="ml-auto flex items-center gap-1.5">
          {files.slice(0, 3).map(f => (
            <div key={f.name} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(59,130,246,0.15)', color: '#60A5FA' }}>
              {f.name.split('.')[0]}
            </div>
          ))}
          {files.length > 3 && <span className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.5 }}>+{files.length - 3}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Drop Zone */}
      <motion.div
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        animate={isDragging ? { scale: 1.01 } : { scale: 1 }}
        className="relative flex flex-col items-center justify-center gap-3 py-10 px-6 rounded-2xl cursor-pointer transition-all"
        style={{
          background: isDragging ? 'rgba(59,130,246,0.12)' : 'rgba(255,255,255,0.03)',
          border: `2px dashed ${isDragging ? 'rgba(59,130,246,0.6)' : 'rgba(255,255,255,0.1)'}`,
          boxShadow: isDragging ? '0 0 32px rgba(59,130,246,0.2)' : 'none',
        }}
      >
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: isDragging ? 'rgba(59,130,246,0.25)' : 'rgba(59,130,246,0.12)', transition: 'all 0.2s' }}>
          <Upload size={24} style={{ color: '#3B82F6' }} />
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold mb-1" style={{ color: '#F5F7FA' }}>Drop PDFs, DOCX, XLSX, PPTX</div>
          <div className="text-xs" style={{ color: '#CBD5E1', opacity: 0.6 }}>or academic resources here</div>
        </div>
        <div className="flex gap-2">
          <button onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'rgba(59,130,246,0.2)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.3)' }}>
            <Upload size={12} /> Upload Files
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#CBD5E1', border: '1px solid rgba(255,255,255,0.1)' }}>
            <FolderOpen size={12} /> Upload Folder
          </button>
        </div>
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,.xlsx,.pptx" className="hidden"
          onChange={e => addFiles(Array.from(e.target.files ?? []))} />
      </motion.div>

      {/* File Cards */}
      {files.length > 0 && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#CBD5E1', opacity: 0.4 }}>
            Uploaded ({files.length})
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <AnimatePresence>
              {files.map((file, i) => (
                <motion.div key={file.name}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }}
                  className="rounded-xl p-3 relative group"
                  style={{ background: 'rgba(21,27,46,0.8)', border: `1px solid ${file.status === 'error' ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.08)'}` }}>
                  <button onClick={() => removeFile(file.name)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: '#CBD5E1' }}>
                    <X size={11} />
                  </button>
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: (TYPE_COLORS[file.type] ?? '#CBD5E1') + '18' }}>
                      <FileText size={15} style={{ color: TYPE_COLORS[file.type] ?? '#CBD5E1' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate" style={{ color: '#F5F7FA' }}>{file.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: (TYPE_COLORS[file.type] ?? '#CBD5E1') + '18', color: TYPE_COLORS[file.type] ?? '#CBD5E1' }}>
                          {file.type}
                        </span>
                        {file.pages > 0 && <span className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.5 }}>{file.pages}p</span>}
                      </div>
                    </div>
                    {file.status === 'done' && <CheckCircle size={13} style={{ color: '#10B981' }} />}
                    {(file.status === 'uploading' || file.status === 'analyzing') && (
                      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                        <Loader size={13} style={{ color: '#F59E0B' }} />
                      </motion.div>
                    )}
                  </div>

                  {file.status === 'done' && (
                    <div className="mt-2 pt-2 flex justify-between" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <span className="text-[10px]" style={{ color: '#22C55E' }}>{file.concepts} concepts</span>
                      <span className="text-[10px]" style={{ color: '#A855F7' }}>{file.cluster}</span>
                    </div>
                  )}
                  {(file.status === 'uploading' || file.status === 'analyzing') && (
                    <div className="mt-2 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                        <motion.div className="h-full rounded-full" style={{ background: '#F59E0B' }}
                          animate={{ width: ['0%', '80%', '60%', '95%'] }}
                          transition={{ duration: 2, repeat: Infinity }} />
                      </div>
                      <div className="text-[10px] mt-1" style={{ color: '#F59E0B', opacity: 0.7 }}>
                        {file.status === 'uploading' ? 'Uploading…' : 'Analyzing…'}
                      </div>
                    </div>
                  )}
                  {file.status === 'error' && (
                    <div className="mt-2 pt-2" style={{ borderTop: '1px solid rgba(239,68,68,0.15)' }}>
                      <div className="text-[10px]" style={{ color: '#FCA5A5' }}>{file.error}</div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
