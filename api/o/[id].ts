/**
 * Dynamic path for `/api/o/<id>` and `/api/o/<id>.gif`.
 * Same handler as `api/o.ts` (query-string form). Edge runtime, matching `api/chat.ts`.
 */
import { handleEmailOpen } from '../../src/lib/email-open';

export const config = { runtime: 'edge' };

export default handleEmailOpen;
