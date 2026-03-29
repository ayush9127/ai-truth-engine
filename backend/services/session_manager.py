"""Session manager — stores analysis results in memory for the prototype"""
import json

class SessionManager:
    def __init__(self):
        self._store = {}

    async def save(self, session_id: str, result: dict):
        self._store[session_id] = result

    async def get(self, session_id: str) -> dict:
        return self._store.get(session_id)
