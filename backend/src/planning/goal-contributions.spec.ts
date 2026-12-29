import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { PlanningEntity } from './planning.entity';
import { SqlPlanningRepository } from './planning.repository';

function repository() {
  const row = {
    id: '1',
    userId: '2',
    kind: 'goals',
    name: 'Reserve',
    currency: 'USD',
    target: '100',
    saved: '0',
    contributionLog: null,
  } as unknown as PlanningEntity;
  const store = {
    findOneBy: jest.fn(async (where: { userId: string; id: string; kind: string }) =>
      where.userId === row.userId && where.id === row.id && where.kind === row.kind
        ? { ...row }
        : null,
    ),
    update: jest.fn(async (where: { saved: string }, changes: Partial<PlanningEntity>) => {
      if (where.saved !== row.saved) return { affected: 0 };
      Object.assign(row, changes);
      return { affected: 1 };
    }),
  };
  return { repo: new SqlPlanningRepository(store as unknown as Repository<PlanningEntity>), row };
}

describe('goal contributions', () => {
  it('adds exact amounts and records each contribution once on retry', async () => {
    const { repo, row } = repository();
    const entry = { id: 'first', amount: '0.1001', createdAt: '2026-01-01T00:00:00Z' };
    await repo.contribute('2', '1', entry);
    await repo.contribute('2', '1', entry);
    expect(row.saved).toBe('0.1001');
    expect(JSON.parse(row.contributionLog!)).toEqual([entry]);
    await expect(repo.contribute('2', '1', { ...entry, amount: '1' })).rejects.toThrow(
      ConflictException,
    );
    await expect(repo.contribute('3', '1', entry)).rejects.toThrow(NotFoundException);
  });

  it('retries concurrent updates without losing contributions', async () => {
    const { repo, row } = repository();
    await Promise.all([
      repo.contribute('2', '1', { id: 'a', amount: '1.2345', createdAt: 'a' }),
      repo.contribute('2', '1', { id: 'b', amount: '2.0001', createdAt: 'b' }),
    ]);
    expect(row.saved).toBe('3.2346');
    expect(JSON.parse(row.contributionLog!)).toHaveLength(2);
  });
});
