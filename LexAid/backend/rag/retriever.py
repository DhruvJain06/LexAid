import os
from typing import List, Dict, Any

# ChromaDB client (persistent)
_chroma_client = None
_collection = None
_embedding_fn = None


def _get_embedding_fn():
    global _embedding_fn
    if _embedding_fn is None:
        from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
        _embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    return _embedding_fn


def _get_collection():
    global _chroma_client, _collection
    if _collection is None:
        import chromadb
        data_dir = os.path.join(os.path.dirname(__file__), "..", "..", "data", "chroma_db")
        os.makedirs(data_dir, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=data_dir)
        _collection = _chroma_client.get_or_create_collection(
            name="legal_docs",
            embedding_function=_get_embedding_fn(),
        )
    return _collection


def query_documents(query: str, n_results: int = 5) -> List[Dict[str, Any]]:
    """
    Embed the query and perform similarity search in ChromaDB.
    Returns list of dicts: {text, source, section, metadata}
    """
    collection = _get_collection()

    count = collection.count()
    if count == 0:
        return []

    # Cap n_results to available docs
    actual_n = min(n_results, count)

    results = collection.query(
        query_texts=[query],
        n_results=actual_n,
        include=["documents", "metadatas", "distances"],
    )

    docs = []
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]

    for doc_text, meta in zip(documents, metadatas):
        docs.append({
            "text": doc_text,
            "source": meta.get("source", "Unknown Act"),
            "section": meta.get("section", ""),
            "metadata": meta,
        })

    return docs


def get_available_acts() -> List[str]:
    """Return list of unique source acts in the knowledge base."""
    collection = _get_collection()
    if collection.count() == 0:
        return []

    results = collection.get(include=["metadatas"])
    sources = set()
    for meta in results.get("metadatas", []):
        if meta and meta.get("source"):
            sources.add(meta["source"])
    return sorted(list(sources))
