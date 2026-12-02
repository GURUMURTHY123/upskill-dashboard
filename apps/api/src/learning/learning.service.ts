import { Injectable, NotFoundException } from '@nestjs/common';
import { Principal } from '../common/types/principal';
import { LearningRepository } from './learning.repository';
import { Catalog, LearnerSnapshot } from './learning.types';

/** Loads the facts for one learner or a whole center. Feature services add their own rules on top. */
@Injectable()
export class LearningService {
  constructor(private readonly repo: LearningRepository) {}

  catalog(): Promise<Catalog> {
    return this.repo.loadCatalog();
  }

  async forStudent(
    studentId: string,
    now: Date,
  ): Promise<{ catalog: Catalog; snapshot: LearnerSnapshot }> {
    const catalog = await this.repo.loadCatalog();
    const snapshot = (await this.repo.loadSnapshots([studentId], now, catalog)).get(studentId);
    if (!snapshot) throw new NotFoundException('Learner not found.');
    return { catalog, snapshot };
  }

  async forCenter(
    principal: Principal,
    now: Date,
  ): Promise<{ catalog: Catalog; snapshots: LearnerSnapshot[] }> {
    const catalog = await this.repo.loadCatalog();
    const ids = await this.repo.studentIdsInCenter(principal.centerId);
    const map = await this.repo.loadSnapshots(ids, now, catalog);
    // Keep the repository's name ordering.
    return { catalog, snapshots: ids.flatMap((id) => (map.has(id) ? [map.get(id)!] : [])) };
  }
}
