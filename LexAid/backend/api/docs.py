from fastapi import APIRouter
from rag.retriever import get_available_acts

router = APIRouter()

# Static list of seeded legal acts (fallback if ChromaDB is empty)
SEEDED_ACTS = [
    {
        "name": "Consumer Protection Act, 2019",
        "description": "Protects consumers against unfair trade practices, defective goods, and deficient services.",
        "key_sections": ["Section 2", "Section 35", "Section 47", "Section 58", "Section 69"],
        "domain": "Consumer Law",
    },
    {
        "name": "Indian Penal Code (IPC), 1860",
        "description": "The main criminal code of India covering offences, their definitions, and punishments.",
        "key_sections": ["Section 302", "Section 304B", "Section 376", "Section 420", "Section 498A"],
        "domain": "Criminal Law",
    },
    {
        "name": "Right to Information Act, 2005",
        "description": "Empowers citizens to request information from public authorities and promotes transparency.",
        "key_sections": ["Section 2", "Section 4", "Section 6", "Section 7", "Section 19"],
        "domain": "RTI",
    },
    {
        "name": "Code of Criminal Procedure (CrPC)",
        "description": "Procedural law for administration of criminal law in India.",
        "key_sections": ["Section 41", "Section 154", "Section 161", "Section 173", "Section 482"],
        "domain": "Criminal Law",
    },
    {
        "name": "Hindu Marriage Act, 1955",
        "description": "Governs marriage, divorce, maintenance, and related matters among Hindus.",
        "key_sections": ["Section 5", "Section 11", "Section 13", "Section 24", "Section 25"],
        "domain": "Family Law",
    },
    {
        "name": "Transfer of Property Act, 1882",
        "description": "Regulates transfer of property by act of parties in India.",
        "key_sections": ["Section 5", "Section 54", "Section 105", "Section 118", "Section 130"],
        "domain": "Property Law",
    },
]


@router.get("/list")
def list_documents():
    """Return list of available legal acts in the knowledge base."""
    # Try to get live list from ChromaDB
    try:
        live_acts = get_available_acts()
        if live_acts:
            # Merge with static metadata
            act_map = {a["name"]: a for a in SEEDED_ACTS}
            result = []
            for act_name in live_acts:
                meta = act_map.get(act_name, {"name": act_name, "description": "", "key_sections": [], "domain": "General"})
                result.append(meta)
            return {"success": True, "data": result}
    except Exception:
        pass

    # Fallback to static list
    return {"success": True, "data": SEEDED_ACTS}
