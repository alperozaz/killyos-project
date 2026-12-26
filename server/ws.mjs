// WebSocket, just enough of it (RFC 6455) that the server needs nothing installed besides Node.
import { createHash } from 'node:crypto';
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
// most: the longest message taken in bytes. It may be raised once somebody has shown who they are
export class Socket {
  constructor(sock, head) {
    Object.assign(this, { sock, buf: Buffer.alloc(0), parts: [], size: 0, op: 0, most: 1 << 16, open: true, heard: Date.now(), out: 0, got: 0, onmessage: null, onclose: null });
    sock.setNoDelay(true); sock.setTimeout(0); sock.on('data', d => { try { this.read(d); } catch { this.end(1002); } }); sock.on('error', () => this.gone()); sock.on('close', () => this.gone()); sock.on('end', () => this.gone()); if (head?.length) setImmediate(() => this.read(head));
  }
  read(d) {
    this.heard = Date.now(); this.got += d.length; this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    for (;;) {
      const b = this.buf; if (!this.open || b.length < 2) return; const fin = b[0] & 128, op = b[0] & 15, masked = b[1] & 128; let n = b[1] & 127, at = 2; if (b[0] & 112 || !masked) return this.end(1002);
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); at = 4; } else if (n === 127) { if (b.length < 10) return; if (b.readUInt32BE(2)) return this.end(1009); n = b.readUInt32BE(6); at = 10; }
      if (op > 7 && (n > 125 || !fin)) return this.end(1002); if (n + this.size > this.most) return this.end(1009); if (b.length < at + 4 + n) return;
      const mask = b.subarray(at, at + 4), data = Buffer.from(b.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3]; this.buf = b.subarray(at + 4 + n);
      if (op === 8) return this.end(1000); if (op === 9) { this.frame(10, data); continue; } if (op === 10) continue; if (op === 0 ? !this.op : op > 2 || this.op) return this.end(1002);
      if (op) this.op = op; this.parts.push(data); this.size += n; if (!fin) { if (this.parts.length > 4096) return this.end(1009); continue; } const all = this.parts.length > 1 ? Buffer.concat(this.parts) : this.parts[0], text = this.op === 1; this.parts = []; this.size = 0; this.op = 0; this.onmessage?.(text ? all.toString('utf8') : all, text);
    }
  }
  frame(op, data) {
    if (!this.open || this.sock.destroyed) return; const n = data.length, h = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10); h[0] = 128 | op; if (n < 126) h[1] = n; else if (n < 65536) { h[1] = 126; h.writeUInt16BE(n, 2); } else { h[1] = 127; h.writeUInt32BE(0, 2); h.writeUInt32BE(n, 6); }
    this.out += n + h.length; this.sock.cork(); this.sock.write(h); this.sock.write(data); this.sock.uncork(); if (this.sock.writableLength > 32 << 20) this.kill();
  }
  // how much is still waiting to leave: a slow line gets fewer movements rather than older ones
  get waiting() { return this.sock.writableLength; }
  text(s) { this.frame(1, Buffer.from(s)); }
  json(o) { this.text(JSON.stringify(o)); }
  bin(b) { this.frame(2, b); }
  ping() { this.frame(9, Buffer.alloc(0)); }
  end(code = 1000) { if (!this.open) return; const b = Buffer.alloc(2); b.writeUInt16BE(code); this.frame(8, b); this.gone(); this.sock.end(); setTimeout(() => this.sock.destroy(), 800).unref(); }
  kill() { this.gone(); this.sock.destroy(); }
  gone() { if (!this.open) return; this.open = false; this.onclose?.(); }
}
// answers a browser that asks to switch over. A page from another address is turned away
export function upgrade(req, sock, head) {
  const key = req.headers['sec-websocket-key'], from = req.headers.origin, no = c => { sock.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`); return null; }; if (!/websocket/i.test(req.headers.upgrade || '') || !key || req.headers['sec-websocket-version'] !== '13') return no('400 Bad Request');
  if (from) { let h = ''; try { h = new URL(from).host; } catch { } if (h !== req.headers.host && h !== req.headers['x-forwarded-host']) return no('403 Forbidden'); }
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`); return new Socket(sock, head);
}
