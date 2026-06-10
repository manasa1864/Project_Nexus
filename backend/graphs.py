import uuid

from fastapi import APIRouter, HTTPException, Depends

from supabase_client import supabase
from graph_builder import build as build_graph
from models import CreateGraphRequest, RenameGraphRequest
from auth import get_session

router = APIRouter(prefix="/graphs", tags=["graphs"])

GROUP_ORDER = ["Today", "Yesterday", "Last 7 days", "Older"]


@router.get("")
def list_graphs(session=Depends(get_session)):
    result = supabase.table("graphs").select("*").eq("user_id", session["user_id"]).execute()

    def sort_key(g):
        try:
            gi = GROUP_ORDER.index(g["group"])
        except ValueError:
            gi = len(GROUP_ORDER)
        return (gi, g["name"])

    return sorted(result.data, key=sort_key)


@router.post("")
def create_graph(body: CreateGraphRequest, session=Depends(get_session)):
    gid = f"g-{uuid.uuid4().hex[:8]}"
    graph = {
        "id": gid,
        "user_id": session["user_id"],
        "name": body.name,
        "group": body.group,
        "documents": 0,
        "concepts": 0,
    }
    supabase.table("graphs").insert(graph).execute()
    return graph


@router.patch("/{graph_id}")
def rename_graph(graph_id: str, body: RenameGraphRequest, session=Depends(get_session)):
    result = supabase.table("graphs").select("id").eq("id", graph_id).eq("user_id", session["user_id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Graph not found")
    supabase.table("graphs").update({"name": body.name}).eq("id", graph_id).execute()
    return {"id": graph_id, "name": body.name}


@router.delete("/{graph_id}")
def delete_graph(graph_id: str, session=Depends(get_session)):
    result = supabase.table("graphs").select("id").eq("id", graph_id).eq("user_id", session["user_id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Graph not found")
    supabase.table("graphs").delete().eq("id", graph_id).execute()
    return {"deleted": graph_id}


@router.get("/{graph_id}/data")
def get_graph_data(graph_id: str, session=Depends(get_session)):
    result = supabase.table("graphs").select("id").eq("id", graph_id).eq("user_id", session["user_id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Graph not found")

    docs = supabase.table("documents").select(
        "id,name,file_type,cluster,concept_list,density,pages"
    ).eq("user_id", session["user_id"]).execute().data

    graph_data = build_graph(docs)
    return {"graph_id": graph_id, **graph_data}


@router.get("/nodes/{node_id}")
def get_node_detail(node_id: str, session=Depends(get_session)):
    doc_result = supabase.table("documents").select("*").eq("id", node_id).eq("user_id", session["user_id"]).execute()
    if doc_result.data:
        return {"type": "document", "data": doc_result.data[0]}

    raise HTTPException(status_code=404, detail=f"Node '{node_id}' not found")
