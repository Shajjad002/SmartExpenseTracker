import { AccountEntity } from '../src/accounts/account.entity';
import {
  AccountPatch,
  IAccountRepository,
  MovementTotals,
  NewAccount,
} from '../src/accounts/account.repository';
import { CategoryEntity, CategoryType } from '../src/categories/category.entity';
import {
  CategoryPatch,
  ICategoryRepository,
  NewCategory,
} from '../src/categories/category.repository';
import { fromScaled, toScaled } from '../src/common/decimal.util';
import { DuplicateNameError } from '../src/common/persistence-errors';

let seq = 1000;
const nextId = () => String(++seq);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase(); // SQL Server CI collation

export class InMemoryAccountRepository implements IAccountRepository {
  rows = new Map<string, AccountEntity>();
  /** Simulated ledger postings. Sprint 4 will replace this with the real ledger. */
  ledger: { userId: string; accountId: string; side: 'Credit' | 'Debit'; amount: string }[] = [];

  /** Test helper: pretend a transaction posted this movement to the account. */
  post(userId: string, accountId: string, side: 'Credit' | 'Debit', amount: string) {
    this.ledger.push({ userId, accountId, side, amount });
  }

  async create(data: NewAccount) {
    this.assertNameFree(data.userId, data.accountName);
    const row = Object.assign(new AccountEntity(), data, {
      id: nextId(),
      isActive: true,
      createdAt: new Date(),
      createdBy: data.userId,
      updatedAt: null,
      updatedBy: null,
      isDeleted: false,
      rowVersion: 1,
    });
    this.rows.set(row.id, row);
    return { ...row };
  }

  async list(userId: string, opts: { includeArchived: boolean }) {
    return [...this.rows.values()]
      .filter((r) => r.userId === userId && !r.isDeleted && (opts.includeArchived || r.isActive))
      .sort((a, b) => a.accountName.localeCompare(b.accountName))
      .map((r) => ({ ...r }));
  }

  async findOwned(userId: string, id: string) {
    const r = this.rows.get(id);
    return r && r.userId === userId && !r.isDeleted ? { ...r } : null;
  }

  async update(userId: string, id: string, patch: AccountPatch, expectedRowVersion: number) {
    const r = this.rows.get(id);
    if (!r || r.userId !== userId || r.isDeleted || r.rowVersion !== expectedRowVersion)
      return null;
    if (patch.accountName) this.assertNameFree(userId, patch.accountName, id);
    Object.assign(r, patch, {
      updatedAt: new Date(),
      updatedBy: userId,
      rowVersion: r.rowVersion + 1,
    });
    return { ...r };
  }

  async hasActivity(userId: string, id: string) {
    return this.ledger.some((l) => l.userId === userId && l.accountId === id);
  }

  async getMovementTotals(userId: string, ids: string[]) {
    const out = new Map<string, MovementTotals>();
    for (const id of ids) {
      const mine = this.ledger.filter((l) => l.userId === userId && l.accountId === id);
      if (!mine.length) continue;
      const sum = (side: 'Credit' | 'Debit') =>
        fromScaled(
          mine.filter((l) => l.side === side).reduce((n, l) => n + toScaled(l.amount), 0n),
        );
      out.set(id, { credits: sum('Credit'), debits: sum('Debit') });
    }
    return out;
  }

  async deleteIfUnused(userId: string, id: string) {
    const r = this.rows.get(id);
    if (!r || r.userId !== userId || r.isDeleted || (await this.hasActivity(userId, id)))
      return false;
    r.isDeleted = true;
    r.isActive = false;
    r.rowVersion += 1;
    return true;
  }

  private assertNameFree(userId: string, name: string, exceptId?: string) {
    const clash = [...this.rows.values()].some(
      (r) => r.userId === userId && !r.isDeleted && r.id !== exceptId && same(r.accountName, name),
    );
    if (clash) throw new DuplicateNameError();
  }
}

const SYSTEM: [CategoryType, string][] = [
  ['Expense', 'Food & Dining'],
  ['Expense', 'Transport'],
  ['Income', 'Salary'],
];

export class InMemoryCategoryRepository implements ICategoryRepository {
  rows = new Map<string, CategoryEntity>();
  /** Category ids that "have transactions" (simulated). */
  used = new Set<string>();

  constructor() {
    for (const [type, name] of SYSTEM) {
      const row = Object.assign(new CategoryEntity(), {
        id: nextId(),
        userId: null,
        name,
        type,
        icon: 'category',
        color: '#78909C',
        isSystem: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: null,
      });
      this.rows.set(row.id, row);
    }
  }

  private visible(userId: string) {
    return [...this.rows.values()].filter((r) => r.isSystem || r.userId === userId);
  }

  async list(userId: string, opts: { type?: CategoryType; includeArchived: boolean }) {
    return this.visible(userId)
      .filter((r) => (!opts.type || r.type === opts.type) && (opts.includeArchived || r.isActive))
      .sort(
        (a, b) =>
          a.type.localeCompare(b.type) ||
          Number(b.isSystem) - Number(a.isSystem) ||
          a.name.localeCompare(b.name),
      )
      .map((r) => ({ ...r }));
  }

  async findVisible(userId: string, id: string) {
    const r = this.rows.get(id);
    return r && (r.isSystem || r.userId === userId) ? { ...r } : null;
  }

  async nameTaken(userId: string, type: CategoryType, name: string, excludeId?: string) {
    return this.visible(userId).some(
      (r) => r.type === type && r.id !== excludeId && same(r.name, name),
    );
  }

  async create(data: NewCategory) {
    if (await this.nameTaken(data.userId!, data.type, data.name)) throw new DuplicateNameError();
    const row = Object.assign(new CategoryEntity(), data, {
      id: nextId(),
      isSystem: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: null,
    });
    this.rows.set(row.id, row);
    return { ...row };
  }

  async update(userId: string, id: string, patch: CategoryPatch) {
    const r = this.rows.get(id);
    if (!r || r.isSystem || r.userId !== userId) return null;
    Object.assign(r, patch, { updatedAt: new Date() });
    return { ...r };
  }

  async deleteIfUnused(userId: string, id: string) {
    const r = this.rows.get(id);
    if (!r || r.isSystem || r.userId !== userId || this.used.has(id)) return false;
    this.rows.delete(id);
    return true;
  }
}
