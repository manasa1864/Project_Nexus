import { X, FileText, ExternalLink, Download, ChevronRight } from 'lucide-react';
import type { SelectedNodeInfo } from './KnowledgeGraph';

interface Props {
  selectedNode: SelectedNodeInfo | null;
  onClose: () => void;
  onNodeFocus: (node: SelectedNodeInfo) => void;
}

const NODE_COLORS: Record<string, string> = {
  document:     '#3B82F6',
  concept:      '#22C55E',
  cluster:      '#A855F7',
  learningPath: '#F59E0B',
};

const DOC_DATA: Record<string, {
  type: string; pages: number; cluster: string;
  summary: string; concepts: string[]; related: string[];
}> = {
  'd-ml': {
    type: 'PDF', pages: 48, cluster: 'Machine Learning',
    summary: 'A comprehensive introduction to machine learning algorithms covering supervised and unsupervised learning, feature engineering, model evaluation, and ensemble methods.',
    concepts: ['Regression', 'Classification', 'Random Forest', 'Gradient Descent', 'Neural Networks'],
    related: ['Statistics.pdf', 'DeepLearning.pdf'],
  },
  'd-stats': {
    type: 'PDF', pages: 32, cluster: 'Statistics',
    summary: 'Statistical foundations for data science covering probability theory, hypothesis testing, Bayesian inference, and statistical learning methods.',
    concepts: ['Probability', 'Bayesian', 'Regression', 'Hypothesis Testing', 'Distributions'],
    related: ['ML.pdf', 'LinearAlgebra.docx'],
  },
  'd-dl': {
    type: 'PDF', pages: 64, cluster: 'Machine Learning',
    summary: 'Deep learning fundamentals including neural network architectures, backpropagation, CNNs, RNNs, attention mechanisms, and transformer models.',
    concepts: ['Neural Networks', 'Gradient Descent', 'Transformers', 'CNNs', 'Backpropagation'],
    related: ['ML.pdf', 'ResearchPaper.pdf'],
  },
  'd-research': {
    type: 'PDF', pages: 22, cluster: 'Research',
    summary: 'Research methodology and academic writing covering literature review, experimental design, statistical analysis, and publication standards.',
    concepts: ['Research Methodology', 'Statistical Analysis', 'Peer Review', 'Literature Review'],
    related: ['Statistics.pdf', 'DeepLearning.pdf'],
  },
  'd-algebra': {
    type: 'DOCX', pages: 58, cluster: 'Mathematics',
    summary: 'Linear algebra essentials for machine learning including vectors, matrices, eigenvalues, SVD, and applications in dimensionality reduction.',
    concepts: ['Matrices', 'Vectors', 'Eigenvalues', 'SVD', 'Linear Transformations'],
    related: ['Statistics.pdf', 'ML.pdf'],
  },
};

const CONCEPT_DATA: Record<string, {
  description: string; importance: number;
  tier: 'foundation' | 'core' | 'advanced'; difficulty: string;
  appearsIn: string[]; related: string[];
  learnFirst: string[]; studyNext: string[];
}> = {
  'con-regression': {
    description: 'A statistical method for modeling the relationship between a dependent variable and one or more independent variables. Fundamental to predictive modeling and inference.',
    importance: 92, tier: 'core', difficulty: 'Intermediate',
    appearsIn: ['ML.pdf', 'Statistics.pdf'],
    related: ['Classification', 'Gradient Descent'],
    learnFirst: ['Linear Algebra', 'Probability'],
    studyNext: ['Neural Networks', 'Random Forest'],
  },
  'con-probability': {
    description: 'The mathematical framework for quantifying uncertainty and randomness. Forms the basis of statistical inference, Bayesian reasoning, and many ML algorithms.',
    importance: 88, tier: 'foundation', difficulty: 'Beginner',
    appearsIn: ['Statistics.pdf', 'ML.pdf'],
    related: ['Bayesian', 'Decision Trees'],
    learnFirst: ['Mathematics', 'Calculus'],
    studyNext: ['Statistics', 'Machine Learning'],
  },
  'con-nn': {
    description: 'Computational models inspired by biological neural networks. Consist of layers of interconnected nodes that learn complex patterns from data through training.',
    importance: 95, tier: 'core', difficulty: 'Intermediate',
    appearsIn: ['DeepLearning.pdf', 'ML.pdf'],
    related: ['Gradient Descent', 'Regression'],
    learnFirst: ['Linear Algebra', 'Calculus', 'Gradient Descent'],
    studyNext: ['CNNs', 'Transformers', 'Reinforcement Learning'],
  },
  'con-gd': {
    description: 'An optimization algorithm that iteratively adjusts model parameters in the direction of steepest descent of the loss function to find minimum loss.',
    importance: 82, tier: 'core', difficulty: 'Intermediate',
    appearsIn: ['ML.pdf', 'DeepLearning.pdf'],
    related: ['Neural Networks', 'Regression'],
    learnFirst: ['Calculus', 'Linear Algebra'],
    studyNext: ['Adam Optimizer', 'Learning Rate Scheduling'],
  },
  'con-classification': {
    description: 'Supervised learning task of predicting which category an input belongs to. Includes binary and multi-class classification problems across many domains.',
    importance: 78, tier: 'core', difficulty: 'Intermediate',
    appearsIn: ['ML.pdf'],
    related: ['Regression', 'Random Forest'],
    learnFirst: ['Probability', 'Linear Algebra'],
    studyNext: ['Ensemble Methods', 'Deep Learning'],
  },
  'con-rf': {
    description: 'Ensemble learning method that builds multiple decision trees and merges them for more accurate and stable predictions. Reduces overfitting significantly.',
    importance: 75, tier: 'advanced', difficulty: 'Advanced',
    appearsIn: ['ML.pdf'],
    related: ['Decision Trees', 'Classification'],
    learnFirst: ['Decision Trees', 'Statistics'],
    studyNext: ['Gradient Boosting', 'XGBoost'],
  },
  'con-bayesian': {
    description: 'Statistical approach that uses Bayes theorem to update probability estimates as more evidence becomes available. Foundation of Bayesian inference.',
    importance: 70, tier: 'advanced', difficulty: 'Advanced',
    appearsIn: ['Statistics.pdf'],
    related: ['Probability', 'Statistical Inference'],
    learnFirst: ['Probability', 'Statistics'],
    studyNext: ['Bayesian Networks', 'MCMC'],
  },
  'con-dt': {
    description: 'Tree-structured model that makes decisions based on feature values. Intuitive, interpretable, and foundational to ensemble methods like Random Forest.',
    importance: 65, tier: 'advanced', difficulty: 'Intermediate',
    appearsIn: ['ML.pdf'],
    related: ['Random Forest', 'Classification'],
    learnFirst: ['Information Theory', 'Probability'],
    studyNext: ['Random Forest', 'XGBoost'],
  },
};

const CLUSTER_DATA: Record<string, {
  description: string; docCount: number; conceptCount: number; keyTopics: string[];
  studyHours: number;
  learningSequence: { id: string; label: string; tier: 'foundation' | 'core' | 'advanced' }[];
  sourceDocs:   { id: string; label: string }[];
  prerequisites: string[];
}> = {
  'c-ml': {
    description: 'Core machine learning algorithms covering supervised, unsupervised, and reinforcement learning paradigms.',
    docCount: 2, conceptCount: 4, studyHours: 16,
    keyTopics: ['Supervised Learning', 'Neural Networks', 'Ensemble Methods'],
    learningSequence: [
      { id: 'con-regression',     label: 'Regression',       tier: 'core'      },
      { id: 'con-classification', label: 'Classification',   tier: 'core'      },
      { id: 'con-gd',             label: 'Gradient Descent', tier: 'core'      },
      { id: 'con-nn',             label: 'Neural Networks',  tier: 'core'      },
    ],
    sourceDocs: [
      { id: 'd-ml', label: 'ML.pdf'           },
      { id: 'd-dl', label: 'DeepLearning.pdf' },
    ],
    prerequisites: ['Mathematics', 'Statistics'],
  },
  'c-stats': {
    description: 'Statistical theory and methods forming the mathematical foundation for data analysis and machine learning.',
    docCount: 1, conceptCount: 5, studyHours: 12,
    keyTopics: ['Probability Theory', 'Hypothesis Testing', 'Bayesian Inference'],
    learningSequence: [
      { id: 'con-probability', label: 'Probability',    tier: 'foundation' },
      { id: 'con-regression',  label: 'Regression',     tier: 'core'      },
      { id: 'con-rf',          label: 'Random Forest',  tier: 'advanced'  },
      { id: 'con-bayesian',    label: 'Bayesian',       tier: 'advanced'  },
      { id: 'con-dt',          label: 'Decision Trees', tier: 'advanced'  },
    ],
    sourceDocs: [
      { id: 'd-stats', label: 'Statistics.pdf' },
    ],
    prerequisites: ['Mathematics'],
  },
  'c-math': {
    description: 'Mathematical foundations including linear algebra, calculus, and discrete math essential for ML algorithms.',
    docCount: 1, conceptCount: 1, studyHours: 8,
    keyTopics: ['Linear Algebra', 'Calculus', 'Optimization'],
    learningSequence: [
      { id: 'con-probability', label: 'Probability', tier: 'foundation' },
    ],
    sourceDocs: [
      { id: 'd-algebra', label: 'LinearAlgebra.docx' },
    ],
    prerequisites: [],
  },
  'c-research': {
    description: 'Academic research methods, publication standards, and scientific writing for producing high-quality research.',
    docCount: 1, conceptCount: 0, studyHours: 6,
    keyTopics: ['Methodology', 'Literature Review', 'Peer Review'],
    learningSequence: [],
    sourceDocs: [
      { id: 'd-research', label: 'ResearchPaper.pdf' },
    ],
    prerequisites: ['Statistics', 'Machine Learning'],
  },
};

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="inline-block px-2 py-0.5 rounded-full text-[11px] font-medium"
      style={{ background: color + '18', color, border: `1px solid ${color}30` }}
    >
      {label}
    </span>
  );
}

export function RightPanel({ selectedNode, onClose, onNodeFocus }: Props) {
  if (!selectedNode) {
    return (
      <div className="w-[300px] flex-shrink-0 flex flex-col p-4 gap-4" style={{ background: '#111827', borderLeft: '1px solid rgba(255,255,255,0.06)', fontFamily: 'Inter, sans-serif' }}>
        <div className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#CBD5E1', opacity: 0.4 }}>Context Panel</div>

        <div>
          <div className="text-xs font-semibold mb-3" style={{ color: '#CBD5E1', opacity: 0.5 }}>Node Legend</div>
          {[
            { color: '#3B82F6', label: 'Documents',     desc: 'Uploaded files'     },
            { color: '#22C55E', label: 'Concepts',      desc: 'Extracted topics'   },
            { color: '#A855F7', label: 'Clusters',      desc: 'Academic domains'   },
            { color: '#F59E0B', label: 'Learning Path', desc: 'Progression steps'  },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: item.color, boxShadow: `0 0 8px ${item.color}60` }} />
              <div>
                <div className="text-xs font-medium" style={{ color: '#F5F7FA' }}>{item.label}</div>
                <div className="text-[11px]" style={{ color: '#CBD5E1', opacity: 0.5 }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>

      </div>
    );
  }

  const color = NODE_COLORS[selectedNode.type] ?? '#CBD5E1';

  const renderContent = () => {
    // ── DOCUMENT ─────────────────────────────────────────────────────────────
    if (selectedNode.type === 'document') {
      const data = DOC_DATA[selectedNode.id];
      if (!data) return null;
      return (
        <>
          <div className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.25)' }}>
                <FileText size={18} style={{ color: '#3B82F6' }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate" style={{ color: '#F5F7FA' }}>{selectedNode.label}</div>
                <div className="flex gap-2 mt-1">
                  <Tag label={data.type} color="#3B82F6" />
                  <span className="text-[11px]" style={{ color: '#CBD5E1', opacity: 0.5 }}>{data.pages} pages</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Cluster</div>
            <Tag label={data.cluster} color="#A855F7" />
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Summary</div>
            <p className="text-xs leading-relaxed" style={{ color: '#CBD5E1' }}>{data.summary}</p>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Concepts Found ({data.concepts.length})</div>
            <div className="flex flex-wrap gap-1.5">
              {data.concepts.map(c => <Tag key={c} label={c} color="#22C55E" />)}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Related Documents</div>
            {data.related.map(r => (
              <div key={r} className="flex items-center gap-2 py-1.5 px-3 rounded-lg mb-1 cursor-pointer transition-colors" style={{ background: 'rgba(255,255,255,0.04)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
              >
                <FileText size={12} style={{ color: '#3B82F6' }} />
                <span className="text-xs flex-1" style={{ color: '#CBD5E1' }}>{r}</span>
                <ChevronRight size={12} style={{ color: '#CBD5E1', opacity: 0.4 }} />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all"
              style={{ background: 'rgba(59,130,246,0.2)', color: '#60A5FA', border: '1px solid rgba(59,130,246,0.3)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.3)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.2)')}
            >
              <ExternalLink size={13} /> Open Document
            </button>
            <button className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium transition-all"
              style={{ background: 'rgba(255,255,255,0.05)', color: '#CBD5E1', border: '1px solid rgba(255,255,255,0.08)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.09)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
            >
              <Download size={13} /> Download Summary
            </button>
          </div>
        </>
      );
    }

    // ── CONCEPT ──────────────────────────────────────────────────────────────
    if (selectedNode.type === 'concept') {
      const data = CONCEPT_DATA[selectedNode.id];
      if (!data) return null;
      const tierColor = data.tier === 'foundation' ? '#22C55E' : data.tier === 'core' ? '#60A5FA' : '#A855F7';
      const tierLabel = data.tier === 'foundation' ? 'Foundation' : data.tier === 'core' ? 'Core Concept' : 'Advanced';
      return (
        <>
          {/* Tier + Importance bar */}
          <div className="rounded-xl p-3" style={{ background: tierColor + '12', border: `1px solid ${tierColor}30` }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold" style={{ color: tierColor }}>{tierLabel}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.25)' }}>
                {data.difficulty}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.6 }}>Importance</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
                <div className="h-full rounded-full" style={{ width: `${data.importance}%`, background: tierColor }} />
              </div>
              <span className="text-[10px] font-bold" style={{ color: tierColor }}>{data.importance}</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Description</div>
            <p className="text-xs leading-relaxed" style={{ color: '#CBD5E1' }}>{data.description}</p>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Learn First</div>
            <div className="flex flex-wrap gap-1.5">
              {data.learnFirst.map(p => <Tag key={p} label={p} color="#F59E0B" />)}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Found In</div>
            {data.appearsIn.map(doc => (
              <div key={doc} className="flex items-center gap-2 py-1.5 px-3 rounded-lg mb-1" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.15)' }}>
                <FileText size={11} style={{ color: '#3B82F6' }} />
                <span className="text-xs" style={{ color: '#60A5FA' }}>{doc}</span>
              </div>
            ))}
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Related Concepts</div>
            <div className="flex flex-wrap gap-1.5">
              {data.related.map(r => <Tag key={r} label={r} color="#A855F7" />)}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Study Next</div>
            <div className="flex flex-col gap-1">
              {data.studyNext.map(t => (
                <div key={t} className="flex items-center gap-2 text-xs py-1" style={{ color: '#CBD5E1' }}>
                  <ChevronRight size={12} style={{ color: '#F59E0B' }} />
                  {t}
                </div>
              ))}
            </div>
          </div>
        </>
      );
    }

    // ── CLUSTER ───────────────────────────────────────────────────────────────
    if (selectedNode.type === 'cluster') {
      const data = CLUSTER_DATA[selectedNode.id];
      if (!data) return null;
      const tierColors = { foundation: '#22C55E', core: '#60A5FA', advanced: '#A855F7' };
      return (
        <>
          {/* Stats bar */}
          <div className="rounded-xl p-4" style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.2)' }}>
            <div className="flex justify-around">
              <div className="text-center">
                <div className="text-xl font-bold" style={{ color: '#C084FC' }}>{data.conceptCount}</div>
                <div className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.6 }}>Concepts</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold" style={{ color: '#C084FC' }}>{data.docCount}</div>
                <div className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.6 }}>Documents</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold" style={{ color: '#F59E0B' }}>{data.studyHours}h</div>
                <div className="text-[10px]" style={{ color: '#CBD5E1', opacity: 0.6 }}>Est. Study</div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Domain</div>
            <p className="text-xs leading-relaxed" style={{ color: '#CBD5E1' }}>{data.description}</p>
          </div>

          {/* Recommended Learning Sequence */}
          {data.learningSequence.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>
                Recommended Learning Sequence
              </div>
              <div className="flex flex-col gap-1">
                {data.learningSequence.map((concept, i) => (
                  <button
                    key={concept.id}
                    onClick={() => onNodeFocus({ id: concept.id, type: 'concept', label: concept.label })}
                    className="flex items-center gap-2.5 py-1.5 px-3 rounded-lg text-left transition-colors w-full"
                    style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.12)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(34,197,94,0.14)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'rgba(34,197,94,0.06)')}
                  >
                    <div className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0"
                      style={{ background: 'rgba(34,197,94,0.18)', color: '#22C55E' }}>
                      {i + 1}
                    </div>
                    <span className="text-xs flex-1" style={{ color: '#86EFAC' }}>{concept.label}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full"
                      style={{ background: tierColors[concept.tier] + '1A', color: tierColors[concept.tier] }}>
                      {concept.tier}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Source Documents */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>
              Supporting Documents
            </div>
            {data.sourceDocs.map(doc => (
              <button
                key={doc.id}
                onClick={() => onNodeFocus({ id: doc.id, type: 'document', label: doc.label })}
                className="flex items-center gap-2 py-1.5 px-3 rounded-lg mb-1.5 text-left transition-colors w-full"
                style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.18)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.15)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(59,130,246,0.06)')}
              >
                <FileText size={12} style={{ color: '#3B82F6' }} />
                <span className="text-xs flex-1" style={{ color: '#93C5FD' }}>{doc.label}</span>
                <ChevronRight size={11} style={{ color: '#3B82F6', opacity: 0.6 }} />
              </button>
            ))}
          </div>

          {/* Prerequisites */}
          {data.prerequisites.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>
                Learn First
              </div>
              <div className="flex flex-wrap gap-1.5">
                {data.prerequisites.map(p => <Tag key={p} label={p} color="#F59E0B" />)}
              </div>
            </div>
          )}

          {/* Key topics */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Key Topics</div>
            <div className="flex flex-wrap gap-1.5">
              {data.keyTopics.map(t => <Tag key={t} label={t} color="#A855F7" />)}
            </div>
          </div>
        </>
      );
    }

    // ── LEARNING PATH ────────────────────────────────────────────────────────
    if (selectedNode.type === 'learningPath') {
      const steps = [
        { label: 'Linear Algebra',  id: 'lp-la'    },
        { label: 'Probability',     id: 'lp-prob'   },
        { label: 'Statistics',      id: 'lp-stats'  },
        { label: 'Mach. Learning',  id: 'lp-ml'     },
        { label: 'Deep Learning',   id: 'lp-dl'     },
      ];
      return (
        <div className="space-y-3">
          <div className="rounded-xl p-4" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <div className="text-xs font-semibold mb-1" style={{ color: '#F59E0B' }}>Learning Path Node</div>
            <p className="text-xs leading-relaxed" style={{ color: '#CBD5E1', opacity: 0.7 }}>
              Part of the recommended progression. Follow the path to build foundational knowledge systematically.
            </p>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#CBD5E1', opacity: 0.4 }}>Full Learning Path</div>
            {steps.map((step, i) => {
              const isActive = step.id === selectedNode.id;
              return (
                <button
                  key={step.id}
                  onClick={() => onNodeFocus({ id: step.id, type: 'learningPath', label: step.label })}
                  className="flex items-center gap-2 mb-2 w-full rounded-lg px-2 py-1 text-left transition-colors"
                  style={{ background: isActive ? 'rgba(245,158,11,0.12)' : 'transparent' }}
                  onMouseEnter={e => !isActive && (e.currentTarget.style.background = 'rgba(245,158,11,0.06)')}
                  onMouseLeave={e => !isActive && (e.currentTarget.style.background = 'transparent')}
                >
                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                    style={{ background: isActive ? '#F59E0B' : 'rgba(245,158,11,0.2)', color: '#F5F7FA' }}
                  >
                    {i + 1}
                  </div>
                  <span className="text-xs" style={{ color: isActive ? '#FCD34D' : '#CBD5E1' }}>{step.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="w-[300px] flex-shrink-0 flex flex-col" style={{ background: '#111827', borderLeft: '1px solid rgba(255,255,255,0.06)', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
          <span className="text-xs font-semibold capitalize" style={{ color: '#F5F7FA' }}>
            {selectedNode.type === 'learningPath' ? 'Learning Path' : selectedNode.type}
          </span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg transition-colors" style={{ color: '#CBD5E1', opacity: 0.5 }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '0.5')}
        >
          <X size={15} />
        </button>
      </div>

      {/* Title */}
      <div className="px-4 pt-4 pb-2">
        <h2 className="text-base font-semibold" style={{ color: '#F5F7FA' }}>{selectedNode.label}</h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 flex flex-col gap-4">
        {renderContent()}
      </div>
    </div>
  );
}
