import { type Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
export function realtime(server: Server, secret: string) {
  const clients = new Set<WebSocket>();
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
  wss.on('connection', ws => {
    const timeout = setTimeout(() => ws.close(4401, 'Authentication required'), 5000);
    let expiration: ReturnType<typeof setTimeout>;
    ws.once('message', raw => {
      try {
        const { token } = JSON.parse(raw.toString()); const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
        if (typeof decoded === 'string' || !decoded.sub || !decoded.exp) throw new Error();
        clearTimeout(timeout); clients.add(ws); ws.send(JSON.stringify({ type: 'ready' }));
        expiration = setTimeout(() => ws.close(4401, 'Session expired'), Math.min(decoded.exp * 1000 - Date.now(), 2_147_483_647));
      } catch { ws.close(4401, 'Invalid session'); }
    });
    ws.on('close', () => { clearTimeout(timeout); clearTimeout(expiration); clients.delete(ws); });
  });
  return {
    notify: () => { for (const ws of clients) if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'changed' })); },
    close: () => { for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
