import io
import re


def extract(data: bytes, filename: str) -> tuple[str, int]:
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext == "pdf":
        return _pdf(data)
    if ext in ("docx", "doc"):
        return _docx(data), 0
    if ext == "txt":
        return _clean(data.decode("utf-8", errors="ignore")), 0
    return "", 0


def _clean(text: str) -> str:
    text = re.sub(r'-\n', '', text)                  # join hyphenated line breaks
    text = re.sub(r'(?<!\n)\n(?!\n)', ' ', text)     # lone newline → space
    text = re.sub(r'[ \t]{2,}', ' ', text)           # collapse spaces
    text = re.sub(r'\n{3,}', '\n\n', text)           # cap blank lines at one
    text = re.sub(r'\(cid:\d+\)', '', text)          # strip PDF encoding artifacts
    return text.strip()


def _pdf(data: bytes) -> tuple[str, int]:
    import pdfplumber

    pages = []
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        n_pages = len(pdf.pages)
        for page in pdf.pages:
            # higher tolerance catches text that sits slightly off-grid
            t = page.extract_text(x_tolerance=3, y_tolerance=3)
            if t and t.strip():
                pages.append(t.strip())

    return _clean("\n\n".join(pages)), n_pages


def _docx(data: bytes) -> str:
    from docx import Document

    doc = Document(io.BytesIO(data))
    parts = []

    for para in doc.paragraphs:
        line = para.text.strip()
        if not line:
            continue
        # mark headings so the NLP layer can treat them as section boundaries
        if para.style.name.startswith("Heading"):
            parts.append(f"\n## {line}")
        else:
            parts.append(line)

    return _clean("\n\n".join(parts))
