import { z } from 'zod';
import { bodyId, brasiliaDateTime } from '../http/schemas';

export const purchaseSchema = z.object({
  club_id: bodyId(),
  loyalty_until: brasiliaDateTime(),
});
export type Purchase = z.output<typeof purchaseSchema>;
