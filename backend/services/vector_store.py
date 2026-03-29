"""
Vector Store — stub for prototype
In production: uses Qdrant for similarity search against known fake embeddings
"""

class VectorStore:
    def check_image_similarity(self, content: bytes) -> bool:
        """Returns True if image is similar to known fakes."""
        # Stub: always returns False (no match)
        return False
