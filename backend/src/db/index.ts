import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';
import { randomUUID } from 'node:crypto';

let dbInstance: any = null;

const createMockDb = () => {
  console.warn('Using mock in-memory database');
  const store: Record<string, any[]> = {};
  
  const getTableName = (table: any) =>
    table?.[Symbol.for('drizzle:Name')] ||
    table?._?.name ||
    table?.name ||
    'unknown';

  const createChain = (tableName: string, data: any[]) => {
    const chain = {
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      offset: () => chain,
      returning: () => chain,
      leftJoin: (profileTable: any) => {
        const profileName = getTableName(profileTable);
        const profiles = store[profileName] || [];
        const joined = data.map((record: any) => {
          const profile = profiles.find((item: any) => item.userId === record.id);
          return profile ? { ...record, ...profile } : record;
        });
        return createChain(tableName, joined);
      },
      execute: async () => data,
      then: (cb: any) => Promise.resolve(data).then(cb),
      catch: (cb: any) => Promise.resolve(data).catch(cb),
    };
    return chain;
  };

  return {
    select: () => ({
      from: (table: any) => {
        const tableName = getTableName(table);
        console.log(`Mock DB: selecting from ${tableName}`);
        return createChain(tableName, store[tableName] || []);
      }
    }),
    insert: (table: any) => ({
      values: (values: any) => {
        const tableName = getTableName(table);
        console.log(`Mock DB: inserting into ${tableName}`, values);
        if (!store[tableName]) store[tableName] = [];
        
        // Simple UUID-like generator
        const id = randomUUID();
          
        const newRecord = { id, ...values, createdAt: new Date() };
        store[tableName].push(newRecord);
        return createChain(tableName, [newRecord]);
      }
    }),
    update: (table: any) => ({
      set: (values: any) => ({
        where: () => createChain(table._.name, [])
      })
    }),
    delete: (table: any) => ({
      where: () => createChain(table._.name, [])
    })
  } as any;
};

export const getDb = () => {
  if (dbInstance) return dbInstance;
  
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL must be configured in production');
    }
    dbInstance = createMockDb();
    return dbInstance;
  }
  
  const client = postgres(databaseUrl);
  dbInstance = drizzle(client, { schema });
  return dbInstance;
};

// Export a proxy to maintain compatibility with existing imports
export const db = new Proxy({} as any, {
  get(_, prop) {
    const instance = getDb();
    return instance[prop];
  }
});
