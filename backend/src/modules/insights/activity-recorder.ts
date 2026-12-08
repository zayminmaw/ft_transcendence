import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InsightsRepository } from './insights.repository';

// Optional clock override; defaults to the current time.
export const ACTIVITY_NOW = Symbol('ACTIVITY_NOW');

// Rows older than this many days are deleted.
export const ACTIVITY_RETENTION_DAYS = 90;

const DAY_MS = 86_400_000;

// Writes the activity rows when a member connects. It must never get in the way of the connection, so every failure is
// logged and swallowed. Days are UTC dates (YYYY-MM-DD).
@Injectable()
export class ActivityRecorder {
  private readonly logger = new Logger(ActivityRecorder.name);
  // Who has already been written today, so a reconnect does not write again. Emptied when the UTC day changes.
  private seenDay?: string;
  private readonly seen = new Set<string>();
  // The last UTC day the old rows were deleted successfully, so a failed delete is tried again on a later connect.
  private purgedDay?: string;
  private purging = false;

  constructor(
    private readonly repository: InsightsRepository,
    @Optional() @Inject(ACTIVITY_NOW) private readonly now: () => Date = () => new Date(),
  ) {}

  // The member connected to the company today. One write per member, company and UTC day for this process. Rows past
  // the retention are deleted once a day, on the first connect that finds that not done yet.
  async markActive(organizationId: string, userId: string): Promise<void> {
    const today = this.today();
    if (this.seenDay !== today) {
      this.seenDay = today;
      this.seen.clear();
    }
    const key = `${organizationId}:${userId}`;
    if (!this.seen.has(key)) {
      // Added before the write, so two sockets connecting together make one write.
      this.seen.add(key);
      try {
        await this.repository.markActive(organizationId, userId, today);
      } catch (error) {
        // Allow a retry on the next connect.
        this.seen.delete(key);
        this.warn('Recording activity failed', error);
      }
    }
    if (this.purgedDay !== today) await this.purge(today);
  }

  // The member came online in the company (a real offline to online change, not a reconnect inside the grace).
  async recordVisit(organizationId: string, userId: string): Promise<void> {
    try {
      await this.repository.addVisit(organizationId, userId, this.today());
    } catch (error) {
      this.warn('Recording a visit failed', error);
    }
  }

  // Marks the day done only when the delete worked. One delete at a time, so connections arriving together do not each
  // run it.
  private async purge(today: string): Promise<void> {
    if (this.purging) return;
    this.purging = true;
    const cutoff = new Date(Date.parse(`${today}T00:00:00Z`) - ACTIVITY_RETENTION_DAYS * DAY_MS).toISOString().slice(0, 10);
    try {
      await this.repository.purgeBefore(cutoff);
      this.purgedDay = today;
    } catch (error) {
      this.warn('Deleting old activity failed', error);
    } finally {
      this.purging = false;
    }
  }

  private today(): string {
    return this.now().toISOString().slice(0, 10);
  }

  private warn(message: string, error: unknown): void {
    this.logger.warn(`${message}: ${error instanceof Error ? error.message : 'unknown error'}`);
  }
}
