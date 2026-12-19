"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const queue_no_show_1 = require("../../../utils/queue-no-show");
const queue_timing_1 = require("../../../utils/queue-timing");
const activeStates = ['waiting', 'called'];
function emitQueueEvent(strapi, eventName, payload) {
    try {
        strapi.eventHub.emit(eventName, payload);
    }
    catch (error) {
        const detail = error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error';
        strapi.log.warn(`[queue-event] ${eventName} delivery failed: ${detail.replace(/[\r\n]/g, ' ').slice(0, 200)}`);
    }
}
function queueEventPayload(queue) {
    return {
        queueDocumentId: queue.documentId,
        queueTitle: queue.queueTitle ?? '',
        queueRequirements: (queue.queueRequirements ?? [])
            .map(({ text, order }) => ({ text, order }))
            .sort((left, right) => left.order - right.order),
    };
}
exports.default = ({ strapi }) => {
    const queues = strapi.db.query('api::queue.queue');
    const entries = strapi.db.query('api::queue-entry.queue-entry');
    async function findQueue(documentId) {
        return (await queues.findOne({
            where: { documentId },
            select: ['id', 'documentId', 'queueState', 'queueTitle', 'queueSpeedInMinutes'],
            populate: {
                queueBranch: { select: ['id'] },
                queueRequirements: { select: ['text', 'order'] },
            },
        }));
    }
    async function queueEnabled(queue) {
        const settings = await (0, queue_no_show_1.resolveQueueSettings)(strapi, queue.queueBranch?.id);
        return settings.allowQueueManagement.value === true;
    }
    async function nextWaitingEntry(queueId) {
        const waiting = (await entries.findMany({
            where: { queueEntryQueue: { id: queueId }, queueEntryState: 'waiting' },
            select: ['id', 'documentId', 'queueEntryPosition', 'queueEntryState'],
            orderBy: { queueEntryPosition: 'asc' },
            limit: 1,
        }));
        const entry = waiting[0];
        if (!entry)
            return null;
        return (await entries.update({
            where: { id: entry.id, queueEntryState: 'waiting' },
            data: { queueEntryState: 'called', queueEntryCalledAt: new Date() },
        }));
    }
    async function findStudent(userId) {
        return strapi.db.query('api::student.student').findOne({
            where: { studentUser: { id: userId }, studentEnrollmentState: 'complete' },
            select: ['id'],
        });
    }
    function entrySummary(entry) {
        return {
            documentId: entry.documentId,
            position: entry.queueEntryPosition,
            state: entry.queueEntryState,
        };
    }
    async function activeQueueSize(queueId) {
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
    async function entrySummaryWithEta(queue, entry) {
        const size = await activeQueueSize(queue.id);
        const etaMinutes = (0, queue_timing_1.calculateQueueEtaMinutes)(entry.queueEntryPosition, queue.queueSpeedInMinutes, size);
        return {
            ...entrySummary(entry),
            queueLength: size,
            ...(etaMinutes === null ? {} : { etaMinutes }),
        };
    }
    return {
        async entries(input) {
            const queue = await findQueue(input.queueDocumentId);
            if (!queue)
                return { ok: false, error: 'not-found' };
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
            });
            const size = await activeQueueSize(queue.id);
            return {
                ok: true,
                data: active.map((entry) => {
                    const etaMinutes = (0, queue_timing_1.calculateQueueEtaMinutes)(entry.queueEntryPosition, queue.queueSpeedInMinutes, size);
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
        async join(input) {
            return strapi.db.transaction(async () => {
                const queue = await findQueue(input.queueDocumentId);
                if (!queue)
                    return { ok: false, error: 'not-found' };
                if (!(await queueEnabled(queue)))
                    return { ok: false, error: 'disabled' };
                if (queue.queueState !== 'open')
                    return { ok: false, error: 'closed' };
                const student = await findStudent(input.userId);
                if (!student)
                    return { ok: false, error: 'forbidden' };
                const existing = (await entries.findOne({
                    where: {
                        queueEntryQueue: { id: queue.id },
                        queueEntryStudent: { id: student.id },
                        queueEntryState: { $in: activeStates },
                    },
                    select: ['id', 'documentId', 'queueEntryPosition', 'queueEntryState'],
                }));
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
                }));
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
                }));
                return { ok: true, data: await entrySummaryWithEta(queue, created) };
            });
        },
        async position(input) {
            const queue = await findQueue(input.queueDocumentId);
            if (!queue)
                return { ok: false, error: 'not-found' };
            const student = await findStudent(input.userId);
            if (!student)
                return { ok: false, error: 'forbidden' };
            const entry = (await entries.findOne({
                where: {
                    queueEntryQueue: { id: queue.id },
                    queueEntryStudent: { id: student.id },
                    queueEntryState: { $in: activeStates },
                },
                select: ['documentId', 'queueEntryPosition', 'queueEntryState'],
            }));
            if (!entry)
                return { ok: false, error: 'not-found' };
            return { ok: true, data: await entrySummaryWithEta(queue, entry) };
        },
        async next(input) {
            let queuePayload;
            const result = await strapi.db.transaction(async () => {
                const queue = await findQueue(input.queueDocumentId);
                if (!queue)
                    return { ok: false, error: 'not-found' };
                if (queue.queueState !== 'open')
                    return { ok: false, error: 'closed' };
                const current = await entries.findOne({
                    where: {
                        queueEntryQueue: { id: queue.id },
                        queueEntryState: 'called',
                    },
                    select: ['id'],
                });
                if (current)
                    return { ok: false, error: 'conflict' };
                const nextEntry = await nextWaitingEntry(queue.id);
                if (!nextEntry)
                    return { ok: false, error: 'not-found' };
                queuePayload = queueEventPayload(queue);
                return { ok: true, data: entrySummary(nextEntry) };
            });
            if (result.ok && queuePayload) {
                emitQueueEvent(strapi, 'queue:up-next', { ...queuePayload, entry: result.data });
            }
            return result;
        },
        async done(input) {
            let queuePayload;
            const result = await strapi.db.transaction(async () => {
                const queue = await findQueue(input.queueDocumentId);
                if (!queue)
                    return { ok: false, error: 'not-found' };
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
                }));
                if (!entry)
                    return { ok: false, error: 'not-found' };
                if (entry.queueEntryState !== 'called')
                    return { ok: false, error: 'conflict' };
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
                }));
                if (sizeBeforeCompletion >= 5) {
                    const serviceMinutes = (0, queue_timing_1.completedServiceMinutes)(entry.queueEntryCalledAt, doneAt);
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
        async requeueNoShows(now = new Date()) {
            const calledEntries = [];
            const batchSize = 250;
            for (let offset = 0;; offset += batchSize) {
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
                }));
                calledEntries.push(...batch);
                if (batch.length < batchSize)
                    break;
            }
            let moved = 0;
            for (const entry of calledEntries) {
                const queue = entry.queueEntryQueue;
                if (!queue)
                    throw new Error('Called queue entry has no queue');
                const calledAt = entry.queueEntryCalledAt
                    ? new Date(entry.queueEntryCalledAt).getTime()
                    : Number.NaN;
                if (!Number.isFinite(calledAt))
                    continue;
                const configuredWait = queue.queueNoShowMinutes;
                const waitMinutes = configuredWait === undefined || configuredWait === null
                    ? (await (0, queue_no_show_1.resolveQueueSettings)(strapi, queue.queueBranch?.id))
                        .queueNoShowWaitMinutes.value
                    : Number(configuredWait);
                if (typeof waitMinutes !== 'number' || !Number.isFinite(waitMinutes) || waitMinutes < 0) {
                    throw new Error('Effective queue no-show wait is invalid');
                }
                if (now.getTime() - calledAt < waitMinutes * 60_000)
                    continue;
                const didMove = await strapi.db.transaction(async () => {
                    const current = (await entries.findOne({
                        where: { id: entry.id, queueEntryState: 'called' },
                        select: ['id', 'queueEntryCalledAt', 'queueEntryRequeueCount'],
                    }));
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
                    }));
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
