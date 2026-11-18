import { IDatabaseAdapter } from './db-adapter';
import { LocalJsonDatabase } from './local-json-db';
import { DynamoDbAdapter } from './dynamodb-adapter';
import { CONFIG } from '../config';

let instance: IDatabaseAdapter | null = null;

export async function getDatabase(): Promise<IDatabaseAdapter> {
  if (instance) return instance;

  if (CONFIG.STORAGE_MODE === 'dynamodb') {
    instance = new DynamoDbAdapter();
  } else {
    instance = new LocalJsonDatabase();
  }

  await instance.init();
  return instance;
}

export * from './db-adapter';
