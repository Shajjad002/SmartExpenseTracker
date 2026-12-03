import 'dotenv/config';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import configuration from '../config/configuration';
import { buildTypeOrmOptions } from './typeorm.config';

/** Used by the TypeORM CLI (migration:run / migration:revert). */
export default new DataSource(buildTypeOrmOptions(configuration().db));
