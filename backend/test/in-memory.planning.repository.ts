import { ConflictException, NotFoundException } from '@nestjs/common';
import { fromScaled, toScaled } from '../src/common/decimal.util';
import type { PlanningRecord } from '../src/planning/planning.entity';
import type { PlanningRepository } from '../src/planning/planning.repository';

/** Isolated persistence for HTTP acceptance tests. */
export class InMemoryPlanningRepository implements PlanningRepository {
  private sequence = 0;
  readonly rows = new Map<string, PlanningRecord>();

  async list(userId: string, kind: PlanningRecord['kind']) {
    return [...this.rows.values()].filter((row) => row.userId === userId && row.kind === kind);
  }

  async create(item: Parameters<PlanningRepository['create']>[0]) {
    const row = { ...item, id: String(++this.sequence), createdAt: new Date() };
    this.rows.set(row.id, row);
    return { ...row };
  }

  private find(userId: string, kind: PlanningRecord['kind'], id: string) {
    const row = this.rows.get(id);
    return row?.userId === userId && row.kind === kind ? row : null;
  }

  async update(
    userId: string,
    kind: PlanningRecord['kind'],
    id: string,
    patch: Parameters<PlanningRepository['update']>[3],
  ) {
    const row = this.find(userId, kind, id);
    return row ? { ...Object.assign(row, patch) } : null;
  }

  async contribute(
    userId: string,
    id: string,
    entry: Parameters<PlanningRepository['contribute']>[2],
  ) {
    const row = this.find(userId, 'goals', id);
    if (!row) throw new NotFoundException('Goal not found.');
    const entries: (typeof entry)[] = JSON.parse(row.contributionLog ?? '[]');
    const existing = entries.find((item) => item.id === entry.id);
    if (existing) {
      if (toScaled(existing.amount) !== toScaled(entry.amount)) throw new ConflictException();
    } else {
      row.saved = fromScaled(toScaled(row.saved) + toScaled(entry.amount));
      row.contributionLog = JSON.stringify([...entries, entry]);
    }
    return { ...row };
  }

  async claimAlert() {}
  async readAlert() {
    return false;
  }
  async remove(userId: string, kind: PlanningRecord['kind'], id: string) {
    return this.find(userId, kind, id) ? this.rows.delete(id) : false;
  }
}
