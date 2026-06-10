from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from auth      import router as auth_router
from documents import router as docs_router
from graphs    import router as graphs_router
from chat      import router as chat_router
from search    import router as search_router
from summaries import router as summaries_router

app = FastAPI(title="Project Nexus API", version="0.1.0")

# Vite dev server runs on 5173, prod build on whatever you deploy to.
# Add your production origin here before going live.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(docs_router)
app.include_router(graphs_router)
app.include_router(chat_router)
app.include_router(search_router)
app.include_router(summaries_router)


@app.get("/health")
def health():
    return {"status": "ok"}
