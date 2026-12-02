import { v4 as uuidv4 } from 'uuid';

// Lightweight in-memory mock for local testing without PostgreSQL / Prisma
function createInMemoryPrisma() {
  const store: Record<string, any[]> = {};

  const getTable = (name: string) => {
    if (!store[name]) store[name] = [];
    return store[name];
  };

  return new Proxy(
    {
      $connect: async () => {},
      $disconnect: async () => {},
      $transaction: async (fn: any) => (typeof fn === 'function' ? fn(prisma) : Promise.all(fn)),
    } as Record<string, any>,
    {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        const table = getTable(prop);
        return {
          findMany: async () => [...table],
          findFirst: async (args?: any) => {
            if (!args?.where) return table[0] ?? null;
            return table.find((row) =>
              Object.entries(args.where).every(([k, v]) => row[k] === v)
            ) ?? null;
          },
          findUnique: async (args?: any) => {
            if (!args?.where) return null;
            return table.find((row) =>
              Object.entries(args.where).every(([k, v]) => row[k] === v)
            ) ?? null;
          },
          create: async (args: any) => {
            const record = { id: uuidv4(), createdAt: new Date(), updatedAt: new Date(), ...args?.data };
            table.push(record);
            return record;
          },
          update: async (args: any) => {
            const idx = table.findIndex((row) =>
              Object.entries(args?.where || {}).every(([k, v]) => row[k] === v)
            );
            if (idx === -1) return { id: uuidv4(), ...args?.data };
            table[idx] = { ...table[idx], ...args?.data, updatedAt: new Date() };
            return table[idx];
          },
          upsert: async (args: any) => {
            const idx = table.findIndex((row) =>
              Object.entries(args?.where || {}).every(([k, v]) => row[k] === v)
            );
            if (idx === -1) {
              const record = { id: uuidv4(), createdAt: new Date(), updatedAt: new Date(), ...args?.create };
              table.push(record);
              return record;
            }
            table[idx] = { ...table[idx], ...args?.update, updatedAt: new Date() };
            return table[idx];
          },
          delete: async () => ({}),
          deleteMany: async () => ({ count: 0 }),
          count: async () => table.length,
        };
      },
    }
  );
}

let prismaInstance: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PrismaClient } = require('@prisma/client');
  prismaInstance = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
} catch {
  console.warn('⚠️  Prisma Client not initialized — using in-memory mock DB for local testing.');
  prismaInstance = createInMemoryPrisma();
}

export const prisma = prismaInstance;
export default prisma;
