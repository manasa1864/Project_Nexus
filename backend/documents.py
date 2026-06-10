import uuid
from datetime import date

from fastapi import APIRouter, HTTPException, UploadFile, File, Depends

from supabase_client import supabase
from auth import get_session
from extractor import extract

router = APIRouter(prefix="/documents", tags=["documents"])
ALLOWED_TYPES = {"pdf", "docx", "xlsx", "pptx", "txt"}
BUCKET = "documents"


@router.get("/stats")
def get_stats(session=Depends(get_session)):
    docs = supabase.table("documents").select("concepts,cluster").eq("user_id", session["user_id"]).execute().data
    clusters = len({d.get("cluster") for d in docs if d.get("cluster")})
    concepts = sum(d.get("concepts") or 0 for d in docs)
    return {"documents": len(docs), "concepts": concepts, "clusters": clusters}


@router.get("")
def list_documents(session=Depends(get_session)):
    result = supabase.table("documents").select("*").eq("user_id", session["user_id"]).order("uploaded_at", desc=True).execute()
    return result.data


@router.get("/{doc_id}")
def get_document(doc_id: str, session=Depends(get_session)):
    result = supabase.table("documents").select("*").eq("id", doc_id).eq("user_id", session["user_id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Document not found")
    return result.data[0]


@router.delete("/{doc_id}")
def delete_document(doc_id: str, session=Depends(get_session)):
    result = supabase.table("documents").select("storage_path").eq("id", doc_id).eq("user_id", session["user_id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Document not found")

    storage_path = result.data[0].get("storage_path")
    if storage_path:
        try:
            supabase.storage.from_(BUCKET).remove([storage_path])
        except Exception:
            pass

    supabase.table("documents").delete().eq("id", doc_id).eq("user_id", session["user_id"]).execute()
    supabase.table("summaries").delete().eq("original_doc_id", doc_id).execute()
    return {"deleted": doc_id}


@router.post("/upload")
async def upload_document(file: UploadFile = File(...), session=Depends(get_session)):
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported file type .{ext}. Allowed: {', '.join(ALLOWED_TYPES)}")

    contents = await file.read()
    if len(contents) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 50 MB)")

    doc_id = f"d-{uuid.uuid4().hex[:8]}"
    user_id = session["user_id"]
    storage_path = f"{user_id}/{doc_id}/{file.filename}"

    extracted_text, page_count = extract(contents, file.filename or "")

    storage_url = ""
    try:
        supabase.storage.from_(BUCKET).upload(
            storage_path,
            contents,
            {"content-type": file.content_type or "application/octet-stream"},
        )
        storage_url = supabase.storage.from_(BUCKET).get_public_url(storage_path)
    except Exception:
        storage_path = ""

    doc = {
        "id": doc_id,
        "user_id": user_id,
        "name": file.filename,
        "file_type": ext.upper(),
        "cluster": "Uncategorized",
        "cluster_id": None,
        "concepts": 0,
        "pages": page_count,
        "uploaded_at": date.today().isoformat(),
        "status": "uploaded",
        "has_summary": False,
        "summary": "",
        "concept_list": [],
        "related_docs": [],
        "density": 0,
        "storage_path": storage_path,
        "storage_url": storage_url,
        "extracted_text": extracted_text,
    }

    supabase.table("documents").insert(doc).execute()
    return doc


@router.get("/{doc_id}/summary")
def get_summary_for_doc(doc_id: str, session=Depends(get_session)):
    doc_result = supabase.table("documents").select("has_summary").eq("id", doc_id).eq("user_id", session["user_id"]).execute()
    if not doc_result.data:
        raise HTTPException(status_code=404, detail="Document not found")
    if not doc_result.data[0]["has_summary"]:
        raise HTTPException(status_code=404, detail="No summary generated yet")

    summary_result = supabase.table("summaries").select("*").eq("original_doc_id", doc_id).execute()
    if not summary_result.data:
        raise HTTPException(status_code=404, detail="Summary not found")
    return summary_result.data[0]
