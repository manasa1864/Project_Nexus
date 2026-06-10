from fastapi import APIRouter, HTTPException, Header
from supabase_client import supabase

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login")
def login(body: dict):
    try:
        res = supabase.auth.sign_in_with_password({"email": body["email"], "password": body["password"]})
        return {
            "token": res.session.access_token,
            "refresh_token": res.session.refresh_token,
            "user": {
                "id": str(res.user.id),
                "email": res.user.email,
                "display_name": res.user.user_metadata.get("full_name", res.user.email),
            },
        }
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid email or password")


@router.post("/signup")
def signup(body: dict):
    try:
        # Admin create_user with email_confirm=True skips confirmation email entirely
        supabase.auth.admin.create_user({
            "email": body["email"],
            "password": body["password"],
            "email_confirm": True,
            "user_metadata": {"full_name": body.get("name", "")},
        })
        # Immediately sign in to get a real session
        sign_in = supabase.auth.sign_in_with_password({
            "email": body["email"],
            "password": body["password"],
        })
        return {
            "access_token": sign_in.session.access_token,
            "refresh_token": sign_in.session.refresh_token,
            "user": {
                "id": str(sign_in.user.id),
                "email": sign_in.user.email,
                "display_name": body.get("name", sign_in.user.email),
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/logout")
def logout():
    return {"ok": True}


def get_session(authorization: str = Header(default="")) -> dict:
    """FastAPI dependency — validates Supabase JWT and returns {user_id, email}."""
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        resp = supabase.auth.get_user(token)
        user = resp.user
        if not user:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"user_id": str(user.id), "email": user.email}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
