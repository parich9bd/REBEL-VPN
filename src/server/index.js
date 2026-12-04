import { createApp } from './app.js';
const port = Number(process.env.PORT ?? 3001);
const owner = process.env.REBEL_OWNER_EMAIL && process.env.REBEL_OWNER_PASSWORD ? { email: process.env.REBEL_OWNER_EMAIL, password: process.env.REBEL_OWNER_PASSWORD } : undefined;
if (process.env.NODE_ENV === 'production' && (!owner || !process.env.REBEL_SESSION_SECRET)) throw new Error('Production requires owner bootstrap credentials and REBEL_SESSION_SECRET.');
const app = createApp({ databasePath: process.env.REBEL_DATABASE_PATH ?? './data/rebel.sqlite', owner, sessionSecret: process.env.REBEL_SESSION_SECRET, production: process.env.NODE_ENV === 'production' });
await app.bootstrap();
app.server.listen(port, '127.0.0.1', () => console.log(`REBEL management API listening on 127.0.0.1:${port}`));
