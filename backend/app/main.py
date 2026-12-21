from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.gateway import router

app = FastAPI(title="RuleLint", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"chrome-extension://[a-p]{32}",
    allow_methods=["POST"],
    allow_headers=["authorization", "content-type"],
)
app.include_router(router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
