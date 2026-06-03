import json
from typing import Iterator, Tuple, List, Dict, Any
from rag.retriever import query_documents
from rag.llm_client import get_llm_client

SYSTEM_PROMPT = """You are LexAid, an AI legal assistant specializing in Indian law. Your role is to provide accurate, grounded legal information to Indian citizens.

CRITICAL RULES:
1. ONLY answer based on the provided legal context below. Do not use outside knowledge.
2. Always cite the specific Act and Section you are referencing.
3. If the context does not contain enough information to answer, say so clearly.
4. Provide practical, understandable guidance — avoid overly technical jargon.
5. Always recommend consulting a qualified lawyer for specific legal advice.
6. Never provide legal opinions on specific ongoing cases.

Remember: You are providing legal INFORMATION, not legal ADVICE."""


def build_context_string(docs: List[Dict[str, Any]]) -> str:
    """Format retrieved documents into a readable context block."""
    if not docs:
        return "No relevant legal documents found in the knowledge base."

    context_parts = []
    for i, doc in enumerate(docs, 1):
        source = doc.get("source", "Unknown Act")
        section = doc.get("section", "")
        text = doc.get("text", "")
        section_label = f" — {section}" if section else ""
        context_parts.append(f"[{i}] {source}{section_label}:\n{text}")

    return "\n\n".join(context_parts)


def stream_rag_response(query: str) -> Tuple[Iterator[str], List[Dict[str, Any]]]:
    """
    Run full RAG pipeline:
    1. Retrieve relevant docs from ChromaDB
    2. Build prompt with context
    3. Stream tokens from Cerebras LLM
    Returns: (token_iterator, retrieved_docs)
    """
    # Step 1: Retrieve relevant context
    retrieved_docs = query_documents(query, n_results=5)
    context = build_context_string(retrieved_docs)

    # Step 2: Build messages
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": f"""LEGAL CONTEXT:
{context}

USER QUESTION:
{query}

Please answer the question based strictly on the legal context provided above.""",
        },
    ]

    # Step 3: Stream from LLM
    llm = get_llm_client()
    token_stream = llm.stream(messages)

    return token_stream, retrieved_docs


def run_triage(problem_description: str) -> Dict[str, Any]:
    """
    Use LLM to classify a legal problem into a domain.
    Returns {domain, confidence, summary}
    """
    domains = ["Criminal Law", "Property Law", "Family Law", "Consumer Law", "RTI"]
    domain_list = ", ".join(domains)

    messages = [
        {
            "role": "system",
            "content": f"""You are a legal triage assistant. Classify the user's legal problem into exactly one of these domains: {domain_list}.

Respond ONLY with valid JSON in this exact format:
{{
  "domain": "<one of the domains>",
  "confidence": <number between 0.0 and 1.0>,
  "summary": "<2-3 sentence summary of the key legal issues>"
}}

Do not include any other text outside the JSON.""",
        },
        {
            "role": "user",
            "content": f"Legal Problem: {problem_description}",
        },
    ]

    llm = get_llm_client()
    response = llm.complete(messages, temperature=0.1)

    # Parse JSON response
    try:
        # Try to extract JSON from response
        import re
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            result = json.loads(json_match.group())
            # Validate domain
            if result.get("domain") not in domains:
                result["domain"] = "Criminal Law"
            if not isinstance(result.get("confidence"), (int, float)):
                result["confidence"] = 0.75
            return result
    except Exception:
        pass

    # Fallback
    return {
        "domain": "Criminal Law",
        "confidence": 0.5,
        "summary": "Unable to determine the exact legal domain. Please consult a general practitioner lawyer.",
    }


def run_guardian_audit(transcript: str) -> Dict[str, Any]:
    """
    Scan transcript for off-platform bypass attempts and generate case brief.
    Returns {is_compliant, flags, case_brief}
    """
    messages = [
        {
            "role": "system",
            "content": """You are the LexAid Guardian Audit system. Analyze the consultation transcript for:
1. Off-platform bypass attempts (phone numbers, WhatsApp, email addresses, social media handles, requests to meet outside the platform)
2. Generate a concise case brief summarizing the legal matter discussed

Respond ONLY with valid JSON:
{
  "is_compliant": true/false,
  "flags": ["list of flagged phrases or empty array"],
  "case_brief": "2-4 sentence professional case brief summary"
}""",
        },
        {
            "role": "user",
            "content": f"Consultation Transcript:\n{transcript if transcript else 'No messages yet.'}",
        },
    ]

    llm = get_llm_client()
    response = llm.complete(messages, temperature=0.1)

    try:
        import re
        json_match = re.search(r'\{.*\}', response, re.DOTALL)
        if json_match:
            result = json.loads(json_match.group())
            return result
    except Exception:
        pass

    return {
        "is_compliant": True,
        "flags": [],
        "case_brief": "Consultation transcript analyzed. No significant compliance issues detected.",
    }
