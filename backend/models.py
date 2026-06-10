from pydantic import BaseModel, Field
from typing import Literal


# ------------------------------------------------------------------
# Auth
# ------------------------------------------------------------------

class LoginResponse(BaseModel):
    token: str
    user: dict


# ------------------------------------------------------------------
# Graphs
# ------------------------------------------------------------------

class CreateGraphRequest(BaseModel):
    name: str
    group: str = "Today"


class RenameGraphRequest(BaseModel):
    name: str


# ------------------------------------------------------------------
# Documents
# ------------------------------------------------------------------

class DocumentResponse(BaseModel):
    id: str
    name: str
    file_type: str
    cluster: str
    cluster_id: str
    concepts: int
    pages: int
    uploaded_at: str
    status: str
    has_summary: bool
    summary: str
    concept_list: list[str]
    related_docs: list[str]
    density: int


# ------------------------------------------------------------------
# Chat
# ------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str
    sources: list[dict] | None = None
    concepts: list[str] | None = None


class ChatRequest(BaseModel):
    session_id: str
    message: str
    node_context: dict | None = None  # { id, type, label } from graph click


class ChatResponse(BaseModel):
    message: ChatMessage
    session_id: str


# ------------------------------------------------------------------
# Search
# ------------------------------------------------------------------

class SearchResult(BaseModel):
    id: str
    type: Literal["document", "concept", "cluster", "learningPath"]
    label: str
    subtitle: str | None = None
