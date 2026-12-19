import { Injectable } from '@nestjs/common';
import { MedicinesService } from '../medicines/medicines.service.js';
import type { CheckPrescription } from './prescriptions.schemas.js';

@Injectable()
export class PrescriptionsService {
  constructor(private readonly medicines: MedicinesService) {}

  /** Looks up the list the patient has checked, in the same order. */
  async check({ medicines }: CheckPrescription) {
    const items = [];
    for (const { name, dosage } of medicines) {
      const found = await this.medicines.findExact(name, dosage);
      const matches = [];
      for (const { id } of found)
        matches.push(await this.medicines.findOne(id));
      items.push({ name, dosage, matches });
    }
    return { items };
  }
}
