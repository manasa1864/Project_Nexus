import re
import math
from collections import Counter


# words that carry no meaning for search purposes
_STOP = {
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those',
    'it', 'its', 'they', 'them', 'their', 'we', 'our', 'you', 'your',
    'he', 'she', 'his', 'her', 'as', 'if', 'not', 'no', 'so', 'also',
    'such', 'than', 'then', 'into', 'over', 'after', 'before', 'between',
    'each', 'which', 'who', 'when', 'where', 'about', 'up', 'out', 'use',
}


def tokenise(text: str) -> list[str]:
    text = re.sub(r'[^\w\s]', ' ', text.lower())
    return [w for w in text.split() if w not in _STOP and len(w) > 2]


def chunk(text: str, size: int = 250, overlap: int = 50) -> list[str]:
    """
    Sliding-window word chunks. Overlap keeps context from bleeding out
    at chunk boundaries — important for multi-sentence definitions.
    """
    words = text.split()
    if not words:
        return []

    out = []
    i = 0
    while i < len(words):
        block = " ".join(words[i : i + size])
        if len(block.strip()) > 80:
            out.append(block.strip())
        i += size - overlap

    return out


def bm25_rank(query: str, chunks: list[str], k1: float = 1.6, b: float = 0.75) -> list[tuple[float, str]]:
    """
    BM25 ranking. Scores every chunk against the query, returns
    (score, chunk) pairs sorted highest first.
    """
    qtoks = tokenise(query)
    if not qtoks:
        return [(0.0, c) for c in chunks]

    tokenised = [tokenise(c) for c in chunks]
    avg_dl = sum(len(t) for t in tokenised) / max(len(tokenised), 1)
    N = len(chunks)

    # inverse document frequency per query term
    idf = {}
    for qt in set(qtoks):
        df = sum(1 for t in tokenised if qt in t)
        idf[qt] = math.log((N - df + 0.5) / (df + 0.5) + 1.0)

    scored = []
    for raw_chunk, toks in zip(chunks, tokenised):
        tf = Counter(toks)
        dl = len(toks)
        score = 0.0
        for qt in qtoks:
            f = tf.get(qt, 0)
            if f == 0:
                continue
            score += idf[qt] * (f * (k1 + 1)) / (f + k1 * (1 - b + b * dl / max(avg_dl, 1)))
        scored.append((score, raw_chunk))

    return sorted(scored, key=lambda x: x[0], reverse=True)


def top_chunks(text: str, query: str, k: int = 10) -> list[str]:
    """
    Returns the k most relevant chunks from text for the given query.
    Falls back to the first k chunks if nothing scores above zero
    (e.g. very short query with no content words).
    """
    pieces = chunk(text)
    if not pieces:
        return []

    ranked = bm25_rank(query, pieces)
    hits = [c for score, c in ranked if score > 0]

    return hits[:k] if hits else [c for _, c in ranked[:k]]
