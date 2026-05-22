from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self._rooms: dict[str, set[WebSocket]] = {}

    async def connect(self, task_id: str, ws: WebSocket):
        await ws.accept()
        self._rooms.setdefault(task_id, set()).add(ws)

    def disconnect(self, task_id: str, ws: WebSocket):
        room = self._rooms.get(task_id)
        if room:
            room.discard(ws)
            if not room:
                del self._rooms[task_id]

    async def broadcast(self, task_id: str, message: dict):
        for ws in self._rooms.get(task_id, set()).copy():
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(task_id, ws)


manager = ConnectionManager()
