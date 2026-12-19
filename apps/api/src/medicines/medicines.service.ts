import { Injectable, NotFoundException } from '@nestjs/common';
import { escapeLike } from '../doctors/doctor-search.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeDosage } from './dosage.js';
import type { SearchMedicines } from './medicines.schemas.js';
import { toSearchText } from './search-text.js';

const MAX_RESULTS = 20;

const fields = {
  id: true,
  name: true,
  molecule: true,
  dosage: true,
  form: true,
  stock: true,
  stockUpdatedAt: true,
} as const;

@Injectable()
export class MedicinesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every word typed must be in the brand or the molecule. */
  async search({ q = '' }: SearchMedicines) {
    const words = toSearchText(q).split(/\s+/).filter(Boolean);
    const where = {
      AND: words.map((word) => ({
        searchText: { contains: escapeLike(word) },
      })),
    };
    const [items, total] = await Promise.all([
      this.prisma.medicine.findMany({
        where,
        select: fields,
        orderBy: [{ name: 'asc' }, { dosage: 'asc' }, { id: 'asc' }],
        take: MAX_RESULTS,
      }),
      this.prisma.medicine.count({ where }),
    ]);
    return { items, total };
  }

  /**
   * The medicines with exactly this brand or molecule, and this dosage. Never a
   * near match: this is used for prescriptions, where close isn't good enough.
   */
  async findExact(name: string, dosage: string) {
    const text = toSearchText(name);
    const rows = await this.prisma.medicine.findMany({
      where: { searchText: { contains: escapeLike(text) } },
      select: fields,
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
    });
    const wanted = normalizeDosage(dosage);
    return rows.filter(
      (row) =>
        [row.name, row.molecule].some((own) => toSearchText(own) === text) &&
        normalizeDosage(row.dosage) === wanted,
    );
  }

  /** The medicine, and the other brands that are exactly the same medicine. */
  async findOne(id: string) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id },
      select: fields,
    });
    if (!medicine) throw new NotFoundException('Médicament introuvable');

    const { molecule, dosage, form } = medicine;
    const alternatives = await this.prisma.medicine.findMany({
      where: { molecule, dosage, form, id: { not: id } },
      select: fields,
      // In the order of the enum: available, low, out of stock.
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
    });
    return { ...medicine, alternatives };
  }
}
