from fastapi import APIRouter, Depends

from supabase_client import supabase
from models import SearchResult
from auth import get_session

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=list[SearchResult])
def search(q: str = "", session=Depends(get_session)):
    if not q or len(q) < 2:
        return []

    q_lower = q.lower()
    results: list[SearchResult] = []
    seen: set[str] = set()

    docs = supabase.table("documents").select("id,name,cluster,concept_list") \
        .eq("user_id", session["user_id"]).execute().data

    for doc in docs:
        if q_lower in doc["name"].lower() or q_lower in (doc.get("cluster") or "").lower():
            if doc["id"] not in seen:
                seen.add(doc["id"])
                results.append(SearchResult(id=doc["id"], type="document", label=doc["name"], subtitle=doc.get("cluster")))

    # Concepts from user docs
    concept_set: dict[str, str] = {}  # label -> cluster
    for doc in docs:
        cl = doc.get("cluster") or ""
        for c in (doc.get("concept_list") or []):
            concept_set.setdefault(c, cl)

    for label, cluster in concept_set.items():
        if q_lower in label.lower():
            cid = f"con-{label.lower().replace(' ', '-')}"
            if cid not in seen:
                seen.add(cid)
                results.append(SearchResult(id=cid, type="concept", label=label, subtitle=cluster or None))

    # Clusters from user docs
    clusters = {(doc.get("cluster") or "Uncategorized") for doc in docs}
    for cl in clusters:
        if q_lower in cl.lower():
            cid = f"c-{cl.lower().replace(' ', '-')}"
            if cid not in seen:
                seen.add(cid)
                results.append(SearchResult(id=cid, type="cluster", label=cl))

    return results[:10]
