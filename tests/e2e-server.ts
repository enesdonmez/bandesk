import { testServer } from './support';
const server = await testServer(3002);
console.log(`Test API ready: ${server.url}`);
process.on('SIGINT', async () => { await server.close(); process.exit(0); });
process.on('SIGTERM', async () => { await server.close(); process.exit(0); });
