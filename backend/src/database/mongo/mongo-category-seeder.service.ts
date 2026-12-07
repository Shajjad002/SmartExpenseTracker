import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { CategoryType } from '../../categories/category.entity';
import { CategoryDoc, CategoryDocument } from './schemas';

const SYSTEM_CATEGORIES: { type: CategoryType; name: string; icon: string; color: string }[] = [
  { type: 'Expense', name: 'Food & Dining', icon: 'restaurant', color: '#FF7043' },
  { type: 'Expense', name: 'Transport', icon: 'directions_bus', color: '#42A5F5' },
  { type: 'Expense', name: 'Shopping', icon: 'shopping_bag', color: '#AB47BC' },
  { type: 'Expense', name: 'Bills & Utilities', icon: 'receipt_long', color: '#26A69A' },
  { type: 'Expense', name: 'Housing', icon: 'home', color: '#8D6E63' },
  { type: 'Expense', name: 'Health', icon: 'local_hospital', color: '#EF5350' },
  { type: 'Expense', name: 'Education', icon: 'school', color: '#5C6BC0' },
  { type: 'Expense', name: 'Entertainment', icon: 'movie', color: '#FFCA28' },
  { type: 'Expense', name: 'Travel', icon: 'flight', color: '#29B6F6' },
  { type: 'Expense', name: 'Other Expense', icon: 'category', color: '#78909C' },
  { type: 'Income', name: 'Salary', icon: 'payments', color: '#66BB6A' },
  { type: 'Income', name: 'Business', icon: 'storefront', color: '#26C6DA' },
  { type: 'Income', name: 'Investment', icon: 'trending_up', color: '#9CCC65' },
  { type: 'Income', name: 'Gift', icon: 'card_giftcard', color: '#EC407A' },
  { type: 'Income', name: 'Other Income', icon: 'category', color: '#78909C' },
];

@Injectable()
export class MongoCategorySeederService implements OnModuleInit {
  constructor(
    @InjectModel(CategoryDoc.name) private readonly categories: Model<CategoryDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await Promise.all(
      SYSTEM_CATEGORIES.map((cat) =>
        this.categories
          .updateOne(
            { isSystem: true, type: cat.type, name: cat.name },
            {
              $setOnInsert: {
                userId: null,
                name: cat.name,
                type: cat.type,
                icon: cat.icon,
                color: cat.color,
                isSystem: true,
                isActive: true,
                createdAt: new Date(),
                updatedAt: null,
              },
            },
            { upsert: true },
          )
          .exec(),
      ),
    );
  }
}
