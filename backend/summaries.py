from fastapi import APIRouter, HTTPException, Depends

from supabase_client import supabase
from auth import get_session

router = APIRouter(prefix="/summaries", tags=["summaries"])


@router.get("")
def list_summaries(session=Depends(get_session)):
    result = supabase.table("summaries").select("*").eq("user_id", session["user_id"]).execute()
    return result.data


@router.get("/{summary_id}")
def get_summary(summary_id: str, session=Depends(get_session)):
    result = supabase.table("summaries").select("*").eq("id", summary_id).eq("user_id", session["user_id"]).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Summary not found")
    return result.data[0]
