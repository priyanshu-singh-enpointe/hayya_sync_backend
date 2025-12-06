

import { PrismaClient } from '@prisma/client';
import logger from '../utils/logger';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' 
      ? ['query', 'error', 'warn'] 
      : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export const initializeDatabase = async (): Promise<void> => {
  try {
    // Test database connection with timeout
    const connectPromise = prisma.$connect();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Database connection timeout')), 5000)
    );
    
    await Promise.race([connectPromise, timeoutPromise]);
    logger.info('Database connection established');
    
    // Run a simple query to verify connection (skip in fast mode)
    if (process.env.SKIP_DB_HEALTH_CHECK !== 'true') {
      await prisma.$queryRaw`SELECT 1`;
      logger.info('Database connection verified');
    }
  } catch (error) {
    logger.error('Failed to initialize database connection', error);
    throw error;
  }
};

export const closeDatabase = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    logger.info('Database connection closed');
  } catch (error) {
    logger.error('Error closing database connection', error);
    throw error;
  }
};

export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('Database health check failed', { error });
    return false;
  }
};

const isDeadlockError = (error: unknown): boolean => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const prismaError = error as any;
  // P2034 is Prisma's deadlock error code
  return prismaError?.code === 'P2034' || 
         prismaError?.message?.includes('deadlock') ||
         prismaError?.message?.includes('Deadlock');
};

const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

type TransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

export const transaction = async <T>(
  callback: (tx: TransactionClient) => Promise<T>,
  maxRetries: number = 3,
  options?: {
    maxWait?: number;
    timeout?: number;
    isolationLevel?: 'ReadUncommitted' | 'ReadCommitted' | 'RepeatableRead' | 'Serializable';
  }
): Promise<T> => {
  let lastError: unknown;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Use interactive transaction for better deadlock handling
      return await prisma.$transaction(
        async (tx) => {
          return await callback(tx);
        },
        {
          maxWait: options?.maxWait || 5000, // 5 seconds max wait
          timeout: options?.timeout || 10000, // 10 seconds timeout
          isolationLevel: options?.isolationLevel || 'ReadCommitted',
        }
      );
    } catch (error) {
      lastError = error;
      
      // If it's a deadlock and we have retries left, retry with exponential backoff
      if (isDeadlockError(error) && attempt < maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 5000); // Max 5 seconds
        logger.warn(`Deadlock detected, retrying transaction (attempt ${attempt + 1}/${maxRetries})`, {
          delay,
          error: error instanceof Error ? error.message : String(error),
        });
        
        await sleep(delay);
        continue;
      }
      
      // If not a deadlock or no retries left, throw the error
      throw error;
    }
  }
  
  // This should never be reached, but TypeScript needs it
  throw lastError;
};

export const readTransaction = async <T>(
  callback: (tx: TransactionClient) => Promise<T>
): Promise<T> => {
  return await transaction(callback, 1, {
    isolationLevel: 'ReadCommitted',
    maxWait: 2000,
    timeout: 5000,
  });
};

export default prisma;
