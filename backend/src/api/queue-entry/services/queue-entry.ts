import type { Core } from '@strapi/strapi';
import { resolveQueueSettings } from '../../../utils/queue-no-show';
import { calculateQueueEtaMinutes, completedServiceMinutes } from '../../../utils/queue-timing';

type Queue = {
  id: number;
  documentId: string;
  queueState: string;
  queueTitle?: string;
  queueRequirements?: Array<{ text: string; order: number }>;
  queueNoShowMinutes?: number | string | null;
  queueSpeedInMinutes?: number | string | null;
  queueBranch?: { id: number } | null;
};

type QueueEntry = {
  id: number;
  documentId: string;
  queueEntryPosition: number;
  queueEntryState: string;
  queueEntryCalledAt?: Date | string | null;
  queueEntryDoneAt?: Date | string | null;
  queueEntryRequeueCount?: number | null;
};

type EntrySummary = {
  documentId: string;
  position: number;
  state: string;
  queueLength?: number;
  etaMinutes?: number | null;
};

type ActiveEntrySummary = EntrySummary & {
  calledAt: Date | string | null;
  studentName: string;
  studentNumber: string;
};

type WorkflowResult =
  | {
      ok: true;
      data: EntrySummary | ActiveEntrySummary[] | (EntrySummary & { next: EntrySummary | null });
    }
  | { ok: false; error: 'not-found' | 'forbidden' | 'disabled' | 'closed' | 'conflict' };

const activeStates = ['waiting', 'called'];

function emitQueueEvent(
  strapi: Core.Strapi,
  eventName: 'queue:updated' | 'queue:up-next',
  payload: Record<string, unknown>,
): void {
  try {
    strapi.eventHub.emit(eventName, payload);
  } catch (error) {
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error';
    strapi.log.warn(
      `[queue-event] ${eventName} delivery failed: ${detail.replace(/[\r\n]/g, ' ').slice(0, 200)}`,
    );
  }
}

function queueEventPayload(queue: Queue) {
  return {
    queueDocumentId: queue.documentId,
    queueTitle: queue.queueTitle ?? '',
    queueRequirements: (queue.queueRequirements ?? [])
      .map(({ text, order }) => ({ text, order }))
      .sort((left, right) => left.order - right.order),
  };
}

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const queues = strapi.db.query('api::queue.queue');
  const entries = strapi.db.query('api::queue-entry.queue-entry');

  async function findQueue(documentId: string): Promise<Queue | null> {
    return (await queues.findOne({
      where: { documentId },
      select: ['id', 'documentId', 'queueState', 'queueTitle', 'queueSpeedInMinutes'],
      populate: {
        queueBranch: { select: ['id'] },
        queueRequirements: { select: ['text', 'order'] },
      },
    })) as Queue | null;
  }

  async function queueEnabled(queue: Queue): Promise<boolean> {
    const settings = await resolveQueueSettings(strapi, queue.queueBranch?.id);
    return settings.allowQueueManagement.value === true;
  }

  async function nextWaitingEntry(queueId: number): Promise<QueueEntry | null> {
    const waiting = (await entries.findMany({
      where: { queueEntryQueue: { id: queueId }, queueEntryState: 'waiting' },
      select: ['id', 'documentId', 'queueEntryPosition', 'queueEntryState'],
      orderBy: { queueEntryPosition: 'asc' },
      limit: 1,
    })) as QueueEntry[];
    const entry = waiting[0];
    if (!entry) return null;
    return (await entries.update({
      where: { id: entry.id, queueEntryState: 'waiting' },
      data: { queueEntryState: 'called', queueEntryCalledAt: new Date() },
    })) as QueueEntry;
  }

  async function findStudent(userId: number) {
    return strapi.db.query('api::student.student').findOne({
      where: { studentUser: { id: userId }, studentEnrollmentState: 'complete' },
      select: ['id'],
    });
  }

  function entrySummary(entry: QueueEntry): EntrySummary {
    return {
      documentId: entry.documentId,
      position: entry.queueEntryPosition,
      state: entry.queueEntryState,
    };
  }

  async function activeQueueSize(queueId: number): Promise<number> {
    const active = await entries.findMany({
      where: {
        queueEntryQueue: { id: queueId },
        queueEntryState: { $in: activeStates },
      },
      select: ['id'],
      limit: 1000,
    });
    return active.length;
  }

  async function entrySummaryWithEta(queue: Queue, entry: QueueEntry): Promise<EntrySummary> {
    const size = await activeQueueSize(queue.id);
    const etaMinutes = calculateQueueEtaMinutes(
      entry.queueEntryPosition,
      queue.queueSpeedInMinutes,
      size,
    );
    return {
      ...entrySummary(entry),
      queueLength: size,
      ...(etaMinutes === null ? {} : { etaMinutes }),
    };
  }

  return {
    async entries(input: {
      queueDocumentId: string;
      page?: number;
      pageSize?: number;
    }): Promise<WorkflowResult> {
      const queue = await findQueue(input.queueDocumentId);
      if (!queue) return { ok: false, error: 'not-found' };

      const page = Math.max(1, Math.floor(input.page ?? 1));
      const pageSize = Math.min(100, Math.max(1, Math.floor(input.pageSize ?? 100)));
      const active = await entries.findMany({
        where: {
          queueEntryQueue: { id: queue.id },
          queueEntryState: { $in: activeStates },
        },
        select: ['documentId', 'queueEntryPosition', 'queueEntryState', 'queueEntryCalledAt'],
        populate: {
          queueEntryStudent: {
            select: ['studentNumber', 'studentFullName'],
          },
        },
        orderBy: [
          { queueEntryState: 'asc' },
          { queueEntryPosition: 'asc' },
        ],
        limit: pageSize,
        offset: (page - 1) * pageSize,
      }) as Array<QueueEntry & {
        queueEntryStudent?: { studentNumber?: string; studentFullName?: string } | null;
      }>;
      const size = await activeQueueSize(queue.id);

      return {
        ok: true,
        data: active.map((entry) => {
          const etaMinutes = calculateQueueEtaMinutes(
            entry.queueEntryPosition,
            queue.queueSpeedInMinutes,
            size,
          );
          return {
            documentId: entry.documentId,
            position: entry.queueEntryPosition,
            state: entry.queueEntryState,
            calledAt: entry.queueEntryCalledAt ?? null,
            studentName: entry.queueEntryStudent?.studentFullName ?? '',
            studentNumber: entry.queueEntryStudent?.studentNumber ?? '',
            ...(etaMinutes === null ? {} : { etaMinutes }),
          };
        }),
      };
    },

    async join(input: { queueDocumentId: string; userId: number }): Promise<WorkflowResult> {
      return strapi.db.transaction(async (): Promise<WorkflowResult> => {
        const queue = await findQueue(input.queueDocumentId);
        if (!queue) return { ok: false, error: 'not-found' };
        if (!(await queueEnabled(queue))) return { ok: false, error: 'disabled' };
        if (queue.queueState !== 'open') return { ok: false, error: 'closed' };

        const student = await findStudent(input.userId);
        if (!student) return { ok: false, error: 'forbidden' };

        const existing = (await entries.findOne({
          where: {
            queueEntryQueue: { id: queue.id },
            queueEntryStudent: { id: student.id },
            queueEntryState: { $in: activeStates },
          },
          select: ['id', 'documentId', 'queueEntryPosition', 'queueEntryState'],
        })) as QueueEntry | null;
        if (existing) {
          return { ok: true, data: await entrySummaryWithEta(queue, existing) };
        }

        const last = (await entries.findMany({
          where: {
            queueEntryQueue: { id: queue.id },
            queueEntryState: { $in: activeStates },
          },
          select: ['queueEntryPosition'],
          orderBy: { queueEntryPosition: 'desc' },
          limit: 1,
        })) as Array<Pick<QueueEntry, 'queueEntryPosition'>>;
        const position = (last[0]?.queueEntryPosition ?? 0) + 1;
        const created = (await entries.create({
          data: {
            queueEntryQueue: queue.id,
            queueEntryStudent: student.id,
            queueEntryPosition: position,
            queueEntryState: 'waiting',
            queueEntryJoinedAt: new Date(),
            queueEntryRequeueCount: 0,
          },
          select: ['documentId', 'queueEntryPosition', 'queueEntryState'],
        })) as QueueEntry;
        return { ok: true, data: await entrySummaryWithEta(queue, created) };
      });
    },

    async position(input: {
      queueDocumentId: string;
      userId: number;
    }): Promise<WorkflowResult> {
      const queue = await findQueue(input.queueDocumentId);
      if (!queue) return { ok: false, error: 'not-found' };
      const student = await findStudent(input.userId);
      if (!student) return { ok: false, error: 'forbidden' };
      const entry = (await entries.findOne({
        where: {
          queueEntryQueue: { id: queue.id },
          queueEntryStudent: { id: student.id },
          queueEntryState: { $in: activeStates },
        },
        select: ['documentId', 'queueEntryPosition', 'queueEntryState'],
      })) as QueueEntry | null;
      if (!entry) return { ok: false, error: 'not-found' };
      return { ok: true, data: await entrySummaryWithEta(queue, entry) };
    },

    async next(input: { queueDocumentId: string }): Promise<WorkflowResult> {
      let queuePayload: ReturnType<typeof queueEventPayload> | undefined;
      const result = await strapi.db.transaction(async (): Promise<WorkflowResult> => {
        const queue = await findQueue(input.queueDocumentId);
        if (!queue) return { ok: false, error: 'not-found' };
        if (queue.queueState !== 'open') return { ok: false, error: 'closed' };

        const current = await entries.findOne({
          where: {
            queueEntryQueue: { id: queue.id },
            queueEntryState: 'called',
          },
          select: ['id'],
        });
        if (current) return { ok: false, error: 'conflict' };

        const nextEntry = await nextWaitingEntry(queue.id);
        if (!nextEntry) return { ok: false, error: 'not-found' };
        queuePayload = queueEventPayload(queue);
        return { ok: true, data: entrySummary(nextEntry) };
      });
      if (result.ok && queuePayload) {
        emitQueueEvent(strapi, 'queue:up-next', { ...queuePayload, entry: result.data });
      }
      return result;
    },

    async done(input: {
      entryDocumentId: string;
      queueDocumentId: string;
      servedById?: number;
    }): Promise<WorkflowResult> {
      let queuePayload: ReturnType<typeof queueEventPayload> | undefined;
      const result = await strapi.db.transaction(async (): Promise<WorkflowResult> => {
        const queue = await findQueue(input.queueDocumentId);
        if (!queue) return { ok: false, error: 'not-found' };
        const entry = (await entries.findOne({
          where: {
            documentId: input.entryDocumentId,
            queueEntryQueue: { id: queue.id },
          },
          select: [
            'id',
            'documentId',
            'queueEntryPosition',
            'queueEntryState',
            'queueEntryCalledAt',
          ],
        })) as QueueEntry | null;
        if (!entry) return { ok: false, error: 'not-found' };
        if (entry.queueEntryState !== 'called') return { ok: false, error: 'conflict' };
        const sizeBeforeCompletion = await activeQueueSize(queue.id);
        const doneAt = new Date();
        const updated = (await entries.update({
          where: { id: entry.id, queueEntryState: 'called' },
          data: {
            queueEntryState: 'done',
            queueEntryDoneAt: doneAt,
            ...(input.servedById === undefined
              ? {}
              : { queueEntryServedBy: input.servedById }),
          },
        })) as QueueEntry;
        if (sizeBeforeCompletion >= 5) {
          const serviceMinutes = completedServiceMinutes(entry.queueEntryCalledAt, doneAt);
          if (serviceMinutes !== null) {
            await queues.update({
              where: { id: queue.id },
              data: { queueSpeedInMinutes: serviceMinutes },
            });
            queue.queueSpeedInMinutes = serviceMinutes;
          }
        }
        const next = await nextWaitingEntry(queue.id);
        queuePayload = queueEventPayload(queue);
        return {
          ok: true,
          data: {
            ...entrySummary(updated),
            next: next ? entrySummary(next) : null,
          },
        };
      });
      if (result.ok && queuePayload) {
        if (!Array.isArray(result.data)) {
          emitQueueEvent(strapi, 'queue:updated', {
            ...queuePayload,
            entry: {
              documentId: result.data.documentId,
              position: result.data.position,
              state: result.data.state,
            },
          });
          if ('next' in result.data && result.data.next) {
            emitQueueEvent(strapi, 'queue:up-next', {
              ...queuePayload,
              entry: result.data.next,
            });
          }
        }
      }
      return result;
    },

    async requeueNoShows(now = new Date()): Promise<number> {
      const calledEntries: Array<QueueEntry & { queueEntryQueue: Queue | null }> = [];
      const batchSize = 250;
      for (let offset = 0; ; offset += batchSize) {
        const batch = (await entries.findMany({
          where: { queueEntryState: 'called' },
          select: [
            'id',
            'documentId',
            'queueEntryPosition',
            'queueEntryState',
            'queueEntryCalledAt',
            'queueEntryRequeueCount',
          ],
          populate: {
            queueEntryQueue: {
              select: ['id', 'queueNoShowMinutes', 'queueTitle', 'documentId'],
              populate: {
                queueBranch: { select: ['id'] },
                queueRequirements: { select: ['text', 'order'] },
              },
            },
          },
          limit: batchSize,
          offset,
        })) as Array<QueueEntry & { queueEntryQueue: Queue | null }>;
        calledEntries.push(...batch);
        if (batch.length < batchSize) break;
      }

      let moved = 0;
      for (const entry of calledEntries) {
        const queue = entry.queueEntryQueue;
        if (!queue) throw new Error('Called queue entry has no queue');
        const calledAt = entry.queueEntryCalledAt
          ? new Date(entry.queueEntryCalledAt).getTime()
          : Number.NaN;
        if (!Number.isFinite(calledAt)) continue;
        const configuredWait = queue.queueNoShowMinutes;
        const waitMinutes =
          configuredWait === undefined || configuredWait === null
            ? (await resolveQueueSettings(strapi, queue.queueBranch?.id))
                .queueNoShowWaitMinutes.value
            : Number(configuredWait);
        if (typeof waitMinutes !== 'number' || !Number.isFinite(waitMinutes) || waitMinutes < 0) {
          throw new Error('Effective queue no-show wait is invalid');
        }
        if (now.getTime() - calledAt < waitMinutes * 60_000) continue;

        const didMove = await strapi.db.transaction(async () => {
          const current = (await entries.findOne({
            where: { id: entry.id, queueEntryState: 'called' },
            select: ['id', 'queueEntryCalledAt', 'queueEntryRequeueCount'],
          })) as Pick<QueueEntry, 'id' | 'queueEntryCalledAt' | 'queueEntryRequeueCount'> | null;
          if (!current || new Date(current.queueEntryCalledAt ?? 0).getTime() !== calledAt) {
            return false;
          }
          const last = (await entries.findMany({
            where: {
              queueEntryQueue: { id: queue.id },
              queueEntryState: { $in: activeStates },
            },
            select: ['queueEntryPosition'],
            orderBy: { queueEntryPosition: 'desc' },
            limit: 1,
          })) as Array<Pick<QueueEntry, 'queueEntryPosition'>>;
          const nextPosition = (last[0]?.queueEntryPosition ?? 0) + 1;
          await entries.update({
            where: { id: current.id, queueEntryState: 'called' },
            data: {
              queueEntryState: 'waiting',
              queueEntryPosition: nextPosition,
              queueEntryCalledAt: null,
              queueEntryRequeueCount: (current.queueEntryRequeueCount ?? 0) + 1,
            },
          });
          return {
            changed: true,
            queue: queueEventPayload(queue),
            entry: {
              documentId: entry.documentId,
              position: nextPosition,
              state: 'waiting',
            },
          };
        });
        if (didMove && didMove.changed) {
          moved += 1;
          emitQueueEvent(strapi, 'queue:updated', {
            ...didMove.queue,
            entry: didMove.entry,
          });
        }
      }
      return moved;
    },
  };
};
