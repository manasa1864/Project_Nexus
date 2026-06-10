"""
In-memory store. Swap this out for a real DB later —
everything here goes through the same dicts so it's easy to migrate.
"""

from datetime import datetime

# ------------------------------------------------------------------
# Documents
# ------------------------------------------------------------------

DOCUMENTS: dict[str, dict] = {
    "d-ml": {
        "id": "d-ml",
        "name": "ML.pdf",
        "file_type": "PDF",
        "cluster": "Machine Learning",
        "cluster_id": "c-ml",
        "concepts": 12,
        "pages": 48,
        "uploaded_at": "2024-01-15",
        "status": "analyzed",
        "has_summary": True,
        "summary": (
            "A comprehensive introduction to machine learning algorithms covering "
            "supervised and unsupervised learning, feature engineering, model "
            "evaluation, and ensemble methods."
        ),
        "concept_list": ["Regression", "Classification", "Random Forest", "Gradient Descent", "Neural Networks"],
        "related_docs": ["d-stats", "d-dl"],
        "density": 87,
    },
    "d-stats": {
        "id": "d-stats",
        "name": "Statistics.pdf",
        "file_type": "PDF",
        "cluster": "Statistics",
        "cluster_id": "c-stats",
        "concepts": 9,
        "pages": 32,
        "uploaded_at": "2024-01-14",
        "status": "analyzed",
        "has_summary": True,
        "summary": (
            "Statistical foundations for data science covering probability theory, "
            "hypothesis testing, Bayesian inference, and statistical learning methods."
        ),
        "concept_list": ["Probability", "Bayesian", "Regression", "Hypothesis Testing", "Distributions"],
        "related_docs": ["d-ml", "d-algebra"],
        "density": 82,
    },
    "d-dl": {
        "id": "d-dl",
        "name": "DeepLearning.pdf",
        "file_type": "PDF",
        "cluster": "Machine Learning",
        "cluster_id": "c-ml",
        "concepts": 15,
        "pages": 64,
        "uploaded_at": "2024-01-13",
        "status": "analyzed",
        "has_summary": True,
        "summary": (
            "Deep learning fundamentals including neural network architectures, "
            "backpropagation, CNNs, RNNs, attention mechanisms, and transformer models."
        ),
        "concept_list": ["Neural Networks", "Gradient Descent", "Transformers", "CNNs", "Backpropagation"],
        "related_docs": ["d-ml", "d-research"],
        "density": 85,
    },
    "d-research": {
        "id": "d-research",
        "name": "ResearchPaper.pdf",
        "file_type": "PDF",
        "cluster": "Research",
        "cluster_id": "c-research",
        "concepts": 7,
        "pages": 22,
        "uploaded_at": "2024-01-12",
        "status": "analyzed",
        "has_summary": False,
        "summary": (
            "Research methodology and academic writing covering literature review, "
            "experimental design, statistical analysis, and publication standards."
        ),
        "concept_list": ["Research Methodology", "Statistical Analysis", "Peer Review", "Literature Review"],
        "related_docs": ["d-stats", "d-dl"],
        "density": 72,
    },
    "d-algebra": {
        "id": "d-algebra",
        "name": "LinearAlgebra.docx",
        "file_type": "DOCX",
        "cluster": "Mathematics",
        "cluster_id": "c-math",
        "concepts": 10,
        "pages": 58,
        "uploaded_at": "2024-01-11",
        "status": "analyzed",
        "has_summary": True,
        "summary": (
            "Linear algebra essentials for machine learning including vectors, matrices, "
            "eigenvalues, SVD, and applications in dimensionality reduction."
        ),
        "concept_list": ["Matrices", "Vectors", "Eigenvalues", "SVD", "Linear Transformations"],
        "related_docs": ["d-stats", "d-ml"],
        "density": 78,
    },
}

# ------------------------------------------------------------------
# Summaries  (generated from docs — only docs with has_summary=True)
# ------------------------------------------------------------------

SUMMARIES: dict[str, dict] = {
    "s-ml": {
        "id": "s-ml",
        "name": "ML_summary.pdf",
        "original_doc_id": "d-ml",
        "original": "ML.pdf",
        "cluster": "Machine Learning",
        "cluster_color": "#A855F7",
        "overview": (
            "A comprehensive overview of machine learning algorithms including supervised "
            "learning (regression, classification, ensemble methods), unsupervised learning "
            "(clustering, dimensionality reduction), and neural network fundamentals."
        ),
        "key_concepts": ["Random Forest", "Gradient Descent", "Neural Networks", "Classification", "Regression"],
        "prerequisites": ["Linear Algebra", "Statistics", "Probability"],
        "related_topics": ["Deep Learning", "Statistics", "Data Science"],
        "pages": 12,
        "date": "2024-01-15",
        "quality": 94,
    },
    "s-stats": {
        "id": "s-stats",
        "name": "Statistics_summary.pdf",
        "original_doc_id": "d-stats",
        "original": "Statistics.pdf",
        "cluster": "Statistics",
        "cluster_color": "#3B82F6",
        "overview": (
            "Statistical foundations covering probability theory, distributions, hypothesis "
            "testing, Bayesian inference, and statistical learning methods with practical "
            "applications for data science."
        ),
        "key_concepts": ["Probability", "Bayesian Inference", "Hypothesis Testing", "Distributions", "Regression"],
        "prerequisites": ["Calculus", "Linear Algebra"],
        "related_topics": ["Machine Learning", "Data Analysis", "Research Methods"],
        "pages": 8,
        "date": "2024-01-14",
        "quality": 91,
    },
    "s-dl": {
        "id": "s-dl",
        "name": "DeepLearning_summary.pdf",
        "original_doc_id": "d-dl",
        "original": "DeepLearning.pdf",
        "cluster": "Machine Learning",
        "cluster_color": "#A855F7",
        "overview": (
            "Deep learning architectures and training methodologies including CNNs for "
            "computer vision, RNNs for sequential data, attention mechanisms, and "
            "transformer models for NLP tasks."
        ),
        "key_concepts": ["Neural Networks", "CNNs", "Transformers", "Backpropagation", "Attention"],
        "prerequisites": ["Linear Algebra", "Calculus", "Machine Learning"],
        "related_topics": ["Computer Vision", "NLP", "Reinforcement Learning"],
        "pages": 16,
        "date": "2024-01-13",
        "quality": 96,
    },
    "s-algebra": {
        "id": "s-algebra",
        "name": "LinearAlgebra_summary.pdf",
        "original_doc_id": "d-algebra",
        "original": "LinearAlgebra.docx",
        "cluster": "Mathematics",
        "cluster_color": "#22C55E",
        "overview": (
            "Essential linear algebra concepts for machine learning practitioners: vectors "
            "and vector spaces, matrix operations, eigendecomposition, SVD, and applications "
            "in dimensionality reduction."
        ),
        "key_concepts": ["Matrices", "Eigenvalues", "SVD", "Vector Spaces", "Linear Transformations"],
        "prerequisites": ["Basic Algebra", "Geometry"],
        "related_topics": ["Machine Learning", "Computer Graphics", "Optimization"],
        "pages": 14,
        "date": "2024-01-11",
        "quality": 89,
    },
}

# ------------------------------------------------------------------
# Graph sessions
# ------------------------------------------------------------------

GRAPHS: dict[str, dict] = {
    "g1": {"id": "g1", "name": "ML Research Graph",     "group": "Today",       "documents": 5, "concepts": 24},
    "g2": {"id": "g2", "name": "Data Analysis Study",   "group": "Today",       "documents": 3, "concepts": 11},
    "g3": {"id": "g3", "name": "Statistics Foundation", "group": "Yesterday",   "documents": 2, "concepts": 9 },
    "g4": {"id": "g4", "name": "Math Prerequisites",    "group": "Last 7 days", "documents": 1, "concepts": 6 },
    "g5": {"id": "g5", "name": "Deep Learning Overview","group": "Last 7 days", "documents": 4, "concepts": 18},
    "g6": {"id": "g6", "name": "Research Methodology",  "group": "Older",       "documents": 2, "concepts": 7 },
}

# ------------------------------------------------------------------
# Graph node + edge data  (all graphs share this for now;
# in a real app you'd store per-graph data separately)
# ------------------------------------------------------------------

GRAPH_NODES = [
    {"id": "c-math",     "type": "cluster",      "label": "Mathematics",       "x": 172,  "y": 366, "radius": 52},
    {"id": "c-ml",       "type": "cluster",      "label": "Machine Learning",  "x": 456,  "y": 334, "radius": 62},
    {"id": "c-stats",    "type": "cluster",      "label": "Statistics",        "x": 782,  "y": 342, "radius": 56},
    {"id": "c-research", "type": "cluster",      "label": "Research",          "x": 1094, "y": 252, "radius": 44},

    {"id": "d-algebra",  "type": "document",     "label": "LinearAlgebra.docx","x": 172,  "y": 82},
    {"id": "d-ml",       "type": "document",     "label": "ML.pdf",            "x": 408,  "y": 82},
    {"id": "d-dl",       "type": "document",     "label": "DeepLearning.pdf",  "x": 580,  "y": 82},
    {"id": "d-stats",    "type": "document",     "label": "Statistics.pdf",    "x": 790,  "y": 82},
    {"id": "d-research", "type": "document",     "label": "ResearchPaper.pdf", "x": 1072, "y": 82},

    {"id": "con-nn",             "type": "concept", "label": "Neural Networks",  "x": 456, "y": 198, "radius": 30, "importance": 3},
    {"id": "con-classification", "type": "concept", "label": "Classification",   "x": 354, "y": 274, "radius": 22, "importance": 2},
    {"id": "con-gd",             "type": "concept", "label": "Gradient Descent", "x": 344, "y": 388, "radius": 24, "importance": 2},
    {"id": "con-regression",     "type": "concept", "label": "Regression",       "x": 638, "y": 326, "radius": 26, "importance": 3},
    {"id": "con-probability",    "type": "concept", "label": "Probability",      "x": 550, "y": 492, "radius": 28, "importance": 3},
    {"id": "con-bayesian",       "type": "concept", "label": "Bayesian",         "x": 790, "y": 208, "radius": 20, "importance": 2},
    {"id": "con-rf",             "type": "concept", "label": "Random Forest",    "x": 926, "y": 358, "radius": 22, "importance": 2},
    {"id": "con-dt",             "type": "concept", "label": "Decision Trees",   "x": 862, "y": 456, "radius": 18, "importance": 1},

    {"id": "lp-la",    "type": "learningPath", "label": "Linear Algebra",  "x": 145,  "y": 608},
    {"id": "lp-prob",  "type": "learningPath", "label": "Probability",     "x": 358,  "y": 608},
    {"id": "lp-stats", "type": "learningPath", "label": "Statistics",      "x": 572,  "y": 608},
    {"id": "lp-ml",    "type": "learningPath", "label": "Mach. Learning",  "x": 786,  "y": 608},
    {"id": "lp-dl",    "type": "learningPath", "label": "Deep Learning",   "x": 1000, "y": 608},
]

GRAPH_EDGES = [
    {"source": "d-algebra",  "target": "c-math",             "type": "source",       "strength": 2},
    {"source": "d-ml",       "target": "c-ml",               "type": "source",       "strength": 2},
    {"source": "d-stats",    "target": "c-stats",            "type": "source",       "strength": 2},
    {"source": "d-research", "target": "c-research",         "type": "source",       "strength": 2},
    {"source": "d-dl",       "target": "con-nn",             "type": "source",       "strength": 3},
    {"source": "d-ml",       "target": "con-regression",     "type": "source",       "strength": 3},
    {"source": "d-ml",       "target": "con-rf",             "type": "source",       "strength": 2},
    {"source": "d-stats",    "target": "con-probability",    "type": "source",       "strength": 3},
    {"source": "d-dl",       "target": "con-gd",             "type": "source",       "strength": 3},
    {"source": "d-ml",       "target": "con-classification", "type": "source",       "strength": 2},
    {"source": "d-stats",    "target": "con-bayesian",       "type": "source",       "strength": 2},
    {"source": "d-stats",    "target": "con-rf",             "type": "source",       "strength": 2},
    {"source": "d-stats",    "target": "con-dt",             "type": "source",       "strength": 1},

    {"source": "c-ml",    "target": "con-nn",             "type": "membership", "strength": 1},
    {"source": "c-ml",    "target": "con-classification", "type": "membership", "strength": 1},
    {"source": "c-ml",    "target": "con-gd",             "type": "membership", "strength": 1},
    {"source": "c-ml",    "target": "con-regression",     "type": "membership", "strength": 1},
    {"source": "c-stats", "target": "con-regression",     "type": "membership", "strength": 1},
    {"source": "c-stats", "target": "con-probability",    "type": "membership", "strength": 1},
    {"source": "c-stats", "target": "con-bayesian",       "type": "membership", "strength": 1},
    {"source": "c-stats", "target": "con-rf",             "type": "membership", "strength": 1},
    {"source": "c-stats", "target": "con-dt",             "type": "membership", "strength": 1},
    {"source": "c-math",  "target": "con-probability",    "type": "membership", "strength": 1},

    {"source": "con-probability", "target": "con-bayesian",       "type": "prerequisite", "strength": 3},
    {"source": "con-probability", "target": "con-regression",     "type": "prerequisite", "strength": 3},
    {"source": "con-probability", "target": "con-classification", "type": "prerequisite", "strength": 2},

    {"source": "con-gd",         "target": "con-nn",             "type": "builds-on", "strength": 3},
    {"source": "con-dt",         "target": "con-rf",             "type": "builds-on", "strength": 3},
    {"source": "con-regression", "target": "con-classification", "type": "builds-on", "strength": 2},

    {"source": "con-rf", "target": "con-classification", "type": "related", "strength": 2},
    {"source": "d-ml",   "target": "d-dl",               "type": "related", "strength": 3},
    {"source": "d-ml",   "target": "d-stats",            "type": "related", "strength": 2},

    {"source": "lp-la",    "target": "d-algebra",  "type": "study-next", "strength": 2},
    {"source": "lp-prob",  "target": "con-probability",  "type": "study-next", "strength": 2},
    {"source": "lp-stats", "target": "c-stats",    "type": "study-next", "strength": 2},
    {"source": "lp-ml",    "target": "c-ml",       "type": "study-next", "strength": 2},
    {"source": "lp-dl",    "target": "d-dl",       "type": "study-next", "strength": 2},
]

# ------------------------------------------------------------------
# Concept detail data
# ------------------------------------------------------------------

CONCEPTS: dict[str, dict] = {
    "con-regression": {
        "id": "con-regression",
        "label": "Regression",
        "description": (
            "A statistical method for modeling the relationship between a dependent variable "
            "and one or more independent variables. Fundamental to predictive modeling and inference."
        ),
        "importance": 92,
        "tier": "core",
        "difficulty": "Intermediate",
        "appears_in": ["ML.pdf", "Statistics.pdf"],
        "related": ["Classification", "Gradient Descent"],
        "learn_first": ["Linear Algebra", "Probability"],
        "study_next": ["Neural Networks", "Random Forest"],
    },
    "con-probability": {
        "id": "con-probability",
        "label": "Probability",
        "description": (
            "The mathematical framework for quantifying uncertainty and randomness. "
            "Forms the basis of statistical inference, Bayesian reasoning, and many ML algorithms."
        ),
        "importance": 88,
        "tier": "foundation",
        "difficulty": "Beginner",
        "appears_in": ["Statistics.pdf", "ML.pdf"],
        "related": ["Bayesian", "Decision Trees"],
        "learn_first": ["Mathematics", "Calculus"],
        "study_next": ["Statistics", "Machine Learning"],
    },
    "con-nn": {
        "id": "con-nn",
        "label": "Neural Networks",
        "description": (
            "Computational models inspired by biological neural networks. Consist of layers "
            "of interconnected nodes that learn complex patterns from data through training."
        ),
        "importance": 95,
        "tier": "core",
        "difficulty": "Intermediate",
        "appears_in": ["DeepLearning.pdf", "ML.pdf"],
        "related": ["Gradient Descent", "Regression"],
        "learn_first": ["Linear Algebra", "Calculus", "Gradient Descent"],
        "study_next": ["Transformers", "CNNs", "RNNs"],
    },
    "con-gd": {
        "id": "con-gd",
        "label": "Gradient Descent",
        "description": (
            "An optimization algorithm used to minimize a loss function by iteratively "
            "moving in the direction of steepest descent. Core to training neural networks."
        ),
        "importance": 85,
        "tier": "core",
        "difficulty": "Intermediate",
        "appears_in": ["ML.pdf", "DeepLearning.pdf"],
        "related": ["Neural Networks", "Regression"],
        "learn_first": ["Calculus", "Linear Algebra"],
        "study_next": ["Neural Networks", "Backpropagation"],
    },
    "con-classification": {
        "id": "con-classification",
        "label": "Classification",
        "description": (
            "Supervised learning task of predicting discrete class labels. Includes binary and "
            "multi-class problems solved by logistic regression, SVMs, decision trees, and more."
        ),
        "importance": 80,
        "tier": "core",
        "difficulty": "Beginner",
        "appears_in": ["ML.pdf"],
        "related": ["Regression", "Random Forest"],
        "learn_first": ["Probability", "Linear Algebra"],
        "study_next": ["Neural Networks", "Ensemble Methods"],
    },
    "con-bayesian": {
        "id": "con-bayesian",
        "label": "Bayesian",
        "description": (
            "A statistical framework that uses prior knowledge alongside observed data to "
            "update probability estimates. Central to Bayesian inference and probabilistic modeling."
        ),
        "importance": 78,
        "tier": "advanced",
        "difficulty": "Advanced",
        "appears_in": ["Statistics.pdf"],
        "related": ["Probability", "Statistical Inference"],
        "learn_first": ["Probability", "Statistics"],
        "study_next": ["Bayesian Networks", "Probabilistic ML"],
    },
    "con-rf": {
        "id": "con-rf",
        "label": "Random Forest",
        "description": (
            "An ensemble method that builds multiple decision trees on random subsets of data "
            "and averages their predictions. Reduces overfitting and handles high-dimensional data well."
        ),
        "importance": 82,
        "tier": "advanced",
        "difficulty": "Intermediate",
        "appears_in": ["ML.pdf", "Statistics.pdf"],
        "related": ["Decision Trees", "Classification"],
        "learn_first": ["Decision Trees", "Probability"],
        "study_next": ["Gradient Boosting", "XGBoost"],
    },
    "con-dt": {
        "id": "con-dt",
        "label": "Decision Trees",
        "description": (
            "Tree-structured models that split data based on feature values to make predictions. "
            "Intuitive, interpretable, and form the building block of ensemble methods."
        ),
        "importance": 72,
        "tier": "advanced",
        "difficulty": "Beginner",
        "appears_in": ["Statistics.pdf"],
        "related": ["Random Forest", "Classification"],
        "learn_first": ["Probability", "Information Theory"],
        "study_next": ["Random Forest", "Gradient Boosting"],
    },
}

# ------------------------------------------------------------------
# Auth tokens (demo — obviously replace with JWT in production)
# ------------------------------------------------------------------

ACTIVE_SESSIONS: dict[str, dict] = {}

# ------------------------------------------------------------------
# Chat history per session
# ------------------------------------------------------------------

CHAT_HISTORY: dict[str, list] = {}

# ------------------------------------------------------------------
# Keyword → response bank  (mirrors what the frontend was faking)
# ------------------------------------------------------------------

CHAT_KB: list[dict] = [
    {
        "keywords": ["machine learning", "ml cluster"],
        "content": (
            "**Machine Learning** is the field of AI that enables computers to learn from data "
            "without explicit programming.\n\nCore paradigms in your documents:\n"
            "- **Supervised Learning** — learns from labeled data\n"
            "- **Unsupervised Learning** — finds hidden patterns in unlabeled data\n"
            "- **Reinforcement Learning** — learns by trial and error with rewards\n\n"
            "Your ML cluster connects Neural Networks, Gradient Descent, Classification, and Regression."
        ),
        "sources": [{"doc": "ML.pdf", "page": 1}, {"doc": "DeepLearning.pdf", "page": 1}],
        "concepts": ["Neural Networks", "Gradient Descent", "Classification", "Regression"],
    },
    {
        "keywords": ["random forest", "forest"],
        "content": (
            "**Random Forest** is an ensemble learning method that constructs multiple decision trees "
            "and outputs the majority class or mean prediction.\n\n"
            "Key advantages:\n"
            "- Reduces overfitting vs. single decision trees\n"
            "- Handles high-dimensional data well\n"
            "- Provides feature importance rankings\n"
            "- Robust to outliers and noise"
        ),
        "sources": [{"doc": "ML.pdf", "page": 12}, {"doc": "Statistics.pdf", "page": 21}],
        "concepts": ["Decision Trees", "Ensemble Learning", "Bagging"],
    },
    {
        "keywords": ["neural network", "neural"],
        "content": (
            "**Neural Networks** are computational models inspired by biological neurons:\n\n"
            "- **Input Layer** — receives features\n"
            "- **Hidden Layers** — extract patterns through weighted connections\n"
            "- **Output Layer** — produces predictions\n\n"
            "Training uses backpropagation and gradient descent to minimize loss."
        ),
        "sources": [{"doc": "DeepLearning.pdf", "page": 3}, {"doc": "ML.pdf", "page": 35}],
        "concepts": ["Gradient Descent", "Backpropagation", "Deep Learning"],
    },
    {
        "keywords": ["regression", "linear regression"],
        "content": (
            "**Regression** models the relationship between variables to predict continuous outcomes.\n\n"
            "Linear regression assumes: y = β₀ + β₁x + ε\n\n"
            "Key types:\n- Simple linear regression\n- Multiple linear regression\n"
            "- Polynomial regression\n- Ridge / Lasso (regularized)"
        ),
        "sources": [{"doc": "Statistics.pdf", "page": 8}, {"doc": "ML.pdf", "page": 5}],
        "concepts": ["Probability", "Gradient Descent", "Regularization"],
    },
    {
        "keywords": ["probability", "bayes", "bayesian"],
        "content": (
            "**Probability Theory** provides the mathematical framework for uncertainty.\n\n"
            "Bayes' theorem: P(A|B) = P(B|A)·P(A) / P(B)\n\n"
            "Key concepts:\n"
            "- Prior probability — belief before evidence\n"
            "- Likelihood — probability of evidence given hypothesis\n"
            "- Posterior — updated belief after evidence"
        ),
        "sources": [{"doc": "Statistics.pdf", "page": 14}],
        "concepts": ["Bayesian", "Statistical Inference", "Conditional Probability"],
    },
    {
        "keywords": ["gradient descent", "gradient", "optimization"],
        "content": (
            "**Gradient Descent** minimizes a loss function by iteratively stepping in the direction "
            "of the negative gradient.\n\n"
            "Variants:\n- **Batch GD** — uses full dataset per step\n"
            "- **Stochastic GD (SGD)** — one sample per step, noisier but faster\n"
            "- **Mini-batch GD** — compromise between the two\n\n"
            "Learning rate controls step size — too high diverges, too low stalls."
        ),
        "sources": [{"doc": "DeepLearning.pdf", "page": 22}],
        "concepts": ["Neural Networks", "Backpropagation", "Optimization"],
    },
    {
        "keywords": ["deep learning", "deep"],
        "content": (
            "**Deep Learning** uses multi-layer neural networks to learn hierarchical representations.\n\n"
            "Key architectures covered in your documents:\n"
            "- **CNNs** — spatial feature extraction for images\n"
            "- **RNNs / LSTMs** — sequential data, time series\n"
            "- **Transformers** — attention-based, state-of-the-art for NLP\n\n"
            "All rely on gradient descent for training via backpropagation."
        ),
        "sources": [{"doc": "DeepLearning.pdf", "page": 1}],
        "concepts": ["Neural Networks", "Transformers", "Backpropagation"],
    },
]


def find_chat_response(query: str) -> dict | None:
    q = query.lower()
    for entry in CHAT_KB:
        if any(kw in q for kw in entry["keywords"]):
            return entry
    return None
