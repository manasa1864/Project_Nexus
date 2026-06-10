import os
from groq import Groq
from fastapi import APIRouter, Depends

from supabase_client import supabase
from models import ChatRequest, ChatResponse, ChatMessage
from auth import get_session
from nlp import top_chunks

router = APIRouter(prefix="/chat", tags=["chat"])
_groq = Groq(api_key=os.environ["GROQ_API_KEY"])
_sessions: dict[str, list] = {}


def _build_context(docs: list[dict], query: str) -> tuple[str, list[dict]]:
    sections, sources = [], []

    for doc in docs:
        raw = (doc.get("extracted_text") or "").strip()
        if not raw:
            continue

        chunks = top_chunks(raw, query, k=10)
        if not chunks:
            continue

        sections.append(f"### {doc['name']}\n\n" + "\n\n".join(chunks))
        sources.append({"doc": doc["name"], "page": 1})

    return "\n\n---\n\n".join(sections), sources


@router.post("", response_model=ChatResponse)
def send_message(body: ChatRequest, session=Depends(get_session)):
    user_id = session["user_id"]
    history = _sessions.setdefault(body.session_id, [])

    docs = supabase.table("documents").select(
        "name, cluster, extracted_text"
    ).eq("user_id", user_id).execute().data

    if not docs:
        reply = ChatMessage(
            role="assistant",
            content="No documents uploaded yet. Add some files and I can answer detailed questions about them.",
        )
        return ChatResponse(message=reply, session_id=body.session_id)

    query = body.message
    if body.node_context:
        query = f"{body.node_context.get('label', '')} {query}"

    context, sources = _build_context(docs, query)
    doc_list = ", ".join(d["name"] for d in docs)

    if context:
        system = f"""\
You are a research assistant with access to the user's uploaded documents.
Documents in the library: {doc_list}

Your job is to answer the user's question thoroughly using the document content below.
Rules:
- Go deep. Define every technical term you mention. Don't assume the user already knows the jargon.
- Walk through concepts step by step when the question calls for it.
- Quote or closely paraphrase the source text where it helps — always say which document it comes from.
- If multiple documents cover the same topic, cross-reference them.
- Do not pad the answer with filler. If the documents don't cover something, say so directly.

Relevant content from the documents:

{context}"""
    else:
        system = (
            f"You are a research assistant. The user has uploaded: {doc_list}. "
            "The document text could not be extracted — tell the user and suggest "
            "checking the file format or re-uploading as a plain PDF or DOCX."
        )

    messages = [{"role": "system", "content": system}]
    messages.extend(history[-10:])
    messages.append({"role": "user", "content": body.message})

    resp = _groq.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=messages,
        temperature=0.4,
        max_tokens=1500,
    )

    answer = resp.choices[0].message.content
    history.append({"role": "user", "content": body.message})
    history.append({"role": "assistant", "content": answer})

    return ChatResponse(
        message=ChatMessage(role="assistant", content=answer, sources=sources[:5]),
        session_id=body.session_id,
    )


@router.delete("/{session_id}/history")
def clear_history(session_id: str, _session=Depends(get_session)):
    _sessions.pop(session_id, None)
    return {"cleared": session_id}
