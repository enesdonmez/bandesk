import tls from 'node:tls';

export async function sendPortalEmail(email: string, link: string): Promise<boolean> {
  const host = process.env.SMTP_HOST, from = process.env.SMTP_FROM;
  if (!host || !from) return false;
  const port = Number(process.env.SMTP_PORT ?? 465);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('SMTP_PORT geçersiz.');
  const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: true });
  socket.setTimeout(10_000);
  const lines: string[] = []; let waiter: (() => void) | undefined; let failWaiter: ((error: Error) => void) | undefined; let failure: Error | undefined;
  const fail = (error: Error) => { failure = error; failWaiter?.(error); failWaiter = undefined; waiter = undefined; };
  socket.on('error', fail); socket.on('timeout', () => { fail(new Error('SMTP zaman aşımı.')); socket.destroy(); }); socket.on('close', () => fail(new Error('SMTP bağlantısı kapandı.')));
  let buffer = '';
  socket.on('data', data => { buffer += data.toString('utf8'); let end; while ((end = buffer.indexOf('\n')) >= 0) { lines.push(buffer.slice(0, end).replace(/\r$/, '')); buffer = buffer.slice(end + 1); waiter?.(); waiter = undefined; } });
  const nextLine = async () => { while (!lines.length) { if (failure) throw failure; await new Promise<void>((resolve, reject) => { waiter = resolve; failWaiter = reject; }); } return lines.shift()!; };
  const reply = async () => { let line = await nextLine(); const code = Number(line.slice(0, 3)); while (line[3] === '-') line = await nextLine(); if (code >= 400 || code < 200) throw new Error(`SMTP ${code}`); return code; };
  const command = async (value: string) => { socket.write(value + '\r\n'); return reply(); };
  try {
    await new Promise<void>((resolve, reject) => { if (failure) { reject(failure); return; } socket.once('secureConnect', resolve); socket.once('error', reject); socket.once('timeout', () => reject(new Error('SMTP zaman aşımı.'))); });
    await reply(); await command('EHLO bandesk');
    if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) await command(`AUTH PLAIN ${Buffer.from(`\0${process.env.SMTP_USER}\0${process.env.SMTP_PASSWORD}`).toString('base64')}`);
    await command(`MAIL FROM:<${from}>`); await command(`RCPT TO:<${email}>`); await command('DATA');
    const message = `From: ${from}\r\nTo: ${email}\r\nSubject: Bandesk portal dogrulama baglantisi\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\nTalebinizi gormek icin bu baglantiyi 30 dakika icinde bir kez acin:\r\n${link}\r\n`;
    socket.write(message.replace(/\n\./g, '\n..') + '\r\n.\r\n'); await reply(); await command('QUIT'); return true;
  } finally { socket.destroy(); }
}
