import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from rag.pipeline import stream_rag_response

router = APIRouter()


class ChatRequest(BaseModel):
    query: str


def generate_sse_stream(query: str):
    """
    Generator that yields SSE events:
      data: <token>\n\n   — for each streamed token
      data: [CITATIONS] {...}\n\n  — citations after stream
      data: [DONE]\n\n   — signals end of stream
    """
    try:
        token_stream, retrieved_docs = stream_rag_response(query)

        for token in token_stream:
            # Escape newlines within token for SSE compliance
            safe_token = token.replace("\n", "\\n")
            yield f"data: {safe_token}\n\n"

        # Send citations
        citations = [
            {
                "source": doc.get("source", ""),
                "section": doc.get("section", ""),
                "snippet": doc.get("text", "")[:200] + "..." if len(doc.get("text", "")) > 200 else doc.get("text", ""),
            }
            for doc in retrieved_docs
        ]
        citations_payload = json.dumps({"citations": citations})
        yield f"data: [CITATIONS] {citations_payload}\n\n"

    except Exception as e:
        error_payload = json.dumps({"error": str(e)})
        yield f"data: [ERROR] {error_payload}\n\n"

    finally:
        yield "data: [DONE]\n\n"


@router.post("/stream")
async def chat_stream(body: ChatRequest):
    if not body.query or not body.query.strip():
        raise HTTPException(status_code=400, detail="Please enter a legal question")

    return StreamingResponse(
        generate_sse_stream(body.query.strip()),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )
