import gc
import time
from pathlib import Path
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.errors import NotFoundError

DATA_FILE       = Path(__file__).parent / "Ufar_full_data.txt"
CHROMA_PATH     = Path(__file__).parent / "chroma_db"
COLLECTION_NAME = "ufar_data"

# ── Tuning knobs ─────────────────────────────────────────────────
CHUNK_SIZE  = 1000
OVERLAP     = 200
BATCH_SIZE  = 10
SLEEP_SEC   = 1.0
# ─────────────────────────────────────────────────────────────────

print("Loading embedding model...")
embedder = SentenceTransformer("all-MiniLM-L6-v2", device="cpu")

import torch
torch.set_grad_enabled(False)
print("Model ready.")


# ----------------------------
# CHUNKING
# ----------------------------
def chunk_text(text: str) -> list[str]:
    chunks = []
    start  = 0
    while start < len(text):
        end = min(start + CHUNK_SIZE, len(text))
        if end < len(text):
            last_newline = text.rfind("\n", start, end)
            if last_newline != -1:
                end = last_newline + 1
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        start = max(end - OVERLAP, start + 1)
    return chunks


# ----------------------------
# INDEXING  (run once)
# ----------------------------
def index_ufar_data() -> bool:
    print("index of chunking")
    if not DATA_FILE.exists():
        print(f"ERROR: File not found: {DATA_FILE}")
        return False

    with open(DATA_FILE, "r", encoding="utf-8") as f:
        text = f.read()

    chunks = chunk_text(text)
    if not chunks:
        print("No chunks generated.")
        return False

    total = len(chunks)
    print(f"Total chunks: {total}")

    client = chromadb.PersistentClient(path=str(CHROMA_PATH))
    try:
        client.delete_collection(COLLECTION_NAME)
    except NotFoundError:
        pass
    collection = client.create_collection(name=COLLECTION_NAME)

    for batch_start in range(0, total, BATCH_SIZE):
        batch = chunks[batch_start : batch_start + BATCH_SIZE]
        ids   = [f"chunk_{batch_start + i}" for i in range(len(batch))]

        print(f"  [{batch_start + len(batch)}/{total}] embedding …", end=" ", flush=True)

        embeddings = embedder.encode(
            batch,
            convert_to_numpy=True,
            show_progress_bar=False,
        )

        collection.add(
            embeddings=embeddings.tolist(),
            documents=batch,
            ids=ids,
        )
        print("saved ✓")

        del embeddings, batch
        gc.collect()
        time.sleep(SLEEP_SEC)

    print(f"\n✅ Done! Indexed {total} chunks.")
    return True


# ----------------------------
# QUERYING  (called by views.py)
# ----------------------------
def get_relevant_context(query: str, top_k: int = 5) -> str:
    client = chromadb.PersistentClient(path=str(CHROMA_PATH))
    try:
        collection = client.get_collection(COLLECTION_NAME)
    except NotFoundError:
        print("Collection not found – run index_ufar_data() first.")
        return ""

    query_embedding = embedder.encode(
        query,
        convert_to_numpy=True,
        show_progress_bar=False,
    )

    results = collection.query(
        query_embeddings=[query_embedding.tolist()],
        n_results=top_k,
    )

    if results["documents"]:
        return "\n\n".join(results["documents"][0])
    return ""


# if __name__ == "__main__":
#     index_ufar_data()


