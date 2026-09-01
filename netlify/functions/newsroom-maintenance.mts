/**
 * Daily upkeep: fact decay, gap analysis, evergreen work, metric rollups.
 *
 * Separate from the five-minute heartbeat because it has a different shape.
 * The heartbeat is latency-sensitive and must never be blocked; this is
 * throughput work that only needs to happen once a day, and running it inside
 * the heartbeat would mean every twelfth tick was slow for no reason.
 *
 * 04:00 UTC is deliberately outside both American and European news hours, so
 * the evergreen writing it queues competes with as little breaking coverage as
 * possible for the same model quota.
 */

import type { Config } from '@netlify/functions';
import { trigger } from './newsroom-cycle.mjs';

export default async () => trigger('maintenance');

export const config: Config = {
  schedule: '0 4 * * *',
};
