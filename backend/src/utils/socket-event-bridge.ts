import type { Core } from '@strapi/strapi';

type SocketEvent =
  | {
      event: 'attendance:session:started';
      payload: {
        sessionDocumentId: string;
        lectureDocumentId: string;
        courseId: number;
        studentUserIds: number[];
      };
    }
  | {
      event: 'attendance:checkin:accepted';
      payload: {
        sessionDocumentId: string;
        lectureDocumentId: string;
        studentUserId: number;
      };
    }
  | {
      event: 'queue:updated' | 'queue:up-next';
      payload: {
        queueDocumentId: string;
        queueTitle: string;
        queueRequirements: Array<{ text: string; order: number }>;
        entry?: { documentId: string; position: number; state: string };
      };
    };

type BridgeOptions = {
  endpoint: string;
  secret: string;
  fetcher?: typeof fetch;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isDocumentId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 128;
}

function toSocketEvent(eventName: string, value: unknown): SocketEvent | null {
  if (!isRecord(value)) return null;

  if (eventName === 'attendance.session.started') {
    if (
      !isDocumentId(value.sessionDocumentId) ||
      !isDocumentId(value.lectureDocumentId) ||
      typeof value.courseId !== 'number' ||
      !Number.isSafeInteger(value.courseId) ||
      value.courseId <= 0 ||
      !Array.isArray(value.studentUserIds)
    ) {
      return null;
    }
    return {
      event: 'attendance:session:started',
      payload: {
        sessionDocumentId: value.sessionDocumentId,
        lectureDocumentId: value.lectureDocumentId,
        courseId: value.courseId,
        studentUserIds: value.studentUserIds.filter(
          (id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0,
        ),
      },
    };
  }

  if (eventName === 'attendance.checkin.accepted') {
    if (
      !isDocumentId(value.sessionDocumentId) ||
      !isDocumentId(value.lectureDocumentId) ||
      typeof value.studentUserId !== 'number' ||
      !Number.isSafeInteger(value.studentUserId) ||
      value.studentUserId <= 0
    ) {
      return null;
    }
    return {
      event: 'attendance:checkin:accepted',
      payload: {
        sessionDocumentId: value.sessionDocumentId,
        lectureDocumentId: value.lectureDocumentId,
        studentUserId: value.studentUserId,
      },
    };
  }

  if (eventName !== 'queue:updated' && eventName !== 'queue:up-next') return null;
  if (
    !isDocumentId(value.queueDocumentId) ||
    typeof value.queueTitle !== 'string' ||
    value.queueTitle.trim().length === 0 ||
    value.queueTitle.trim().length > 120 ||
    !Array.isArray(value.queueRequirements)
  ) {
    return null;
  }

  const queueRequirements: Array<{ text: string; order: number }> = [];
  for (const requirement of value.queueRequirements) {
    if (
      !isRecord(requirement) ||
      typeof requirement.text !== 'string' ||
      requirement.text.trim().length === 0 ||
      requirement.text.trim().length > 100 ||
      typeof requirement.order !== 'number' ||
      !Number.isSafeInteger(requirement.order) ||
      requirement.order < 0
    ) {
      return null;
    }
    queueRequirements.push({ text: requirement.text.trim(), order: requirement.order });
  }
  queueRequirements.sort((left, right) => left.order - right.order);

  const payload: Extract<SocketEvent, { event: 'queue:updated' | 'queue:up-next' }>['payload'] = {
    queueDocumentId: value.queueDocumentId,
    queueTitle: value.queueTitle.trim(),
    queueRequirements,
  };
  if (value.entry !== undefined) {
    if (
      !isRecord(value.entry) ||
      !isDocumentId(value.entry.documentId) ||
      typeof value.entry.position !== 'number' ||
      !Number.isSafeInteger(value.entry.position) ||
      value.entry.position < 1 ||
      typeof value.entry.state !== 'string' ||
      value.entry.state.length === 0 ||
      value.entry.state.length > 30
    ) {
      return null;
    }
    payload.entry = {
      documentId: value.entry.documentId,
      position: value.entry.position,
      state: value.entry.state,
    };
  }
  if (eventName === 'queue:up-next' && !payload.entry) return null;

  return {
    event: eventName,
    payload,
  };
}

export function registerSocketEventBridge(
  strapi: Pick<Core.Strapi, 'eventHub' | 'log'>,
  options: BridgeOptions,
): void {
  if (!options.secret) {
    strapi.log.warn('[socket-bridge] disabled: SOCKET_BACKEND_SECRET is not configured');
    return;
  }

  const endpoint = new URL(options.endpoint);
  if (endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') {
    throw new Error('SOCKET_INGRESS_URL must use HTTP or HTTPS');
  }

  const fetcher = options.fetcher ?? fetch;
  let mainSocketConnected = false;
  const healthEndpoint = new URL('/internal/bridge/health', endpoint.origin);

  void (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4_000);
    try {
      const response = await fetcher(healthEndpoint, {
        method: 'GET',
        headers: { 'x-niliq-socket-secret': options.secret },
        signal: controller.signal,
      });
      await response.arrayBuffer();
      if (!response.ok) {
        strapi.log.warn(`[socket-bridge] startup connection check failed: status=${response.status}`);
        return;
      }
      mainSocketConnected = true;
      strapi.log.info('[socket-bridge] connected to main socket');
    } catch (error) {
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      strapi.log.warn(`[socket-bridge] startup connection check failed: ${errorType}`);
    } finally {
      clearTimeout(timeout);
    }
  })();

  const forward = (sourceEvent: string, value: unknown) => {
    const socketEvent = toSocketEvent(sourceEvent, value);
    if (!socketEvent) {
      strapi.log.warn(`[socket-bridge] dropped invalid payload for ${sourceEvent}`);
      return;
    }

    void (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4_000);
      try {
        const response = await fetcher(endpoint, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-niliq-socket-secret': options.secret,
          },
          body: JSON.stringify(socketEvent),
          signal: controller.signal,
        });
        await response.arrayBuffer();
        if (!response.ok) {
          if (mainSocketConnected) strapi.log.warn('[socket-bridge] disconnected from main socket');
          mainSocketConnected = false;
          strapi.log.warn(
            `[socket-bridge] delivery failed for ${socketEvent.event}: status=${response.status}`,
          );
        } else if (!mainSocketConnected) {
          mainSocketConnected = true;
          strapi.log.info('[socket-bridge] connected to main socket');
        }
      } catch (error) {
        if (mainSocketConnected) strapi.log.warn('[socket-bridge] disconnected from main socket');
        mainSocketConnected = false;
        const errorType = error instanceof Error ? error.name : 'UnknownError';
        strapi.log.warn(
          `[socket-bridge] delivery failed for ${socketEvent.event}: ${errorType}`,
        );
      } finally {
        clearTimeout(timeout);
      }
    })();
  };

  strapi.eventHub.on('attendance.session.started', async (payload) => {
    forward('attendance.session.started', payload);
  });
  strapi.eventHub.on('attendance.checkin.accepted', async (payload) => {
    forward('attendance.checkin.accepted', payload);
  });
  strapi.eventHub.on('queue:updated', async (payload) => {
    forward('queue:updated', payload);
  });
  strapi.eventHub.on('queue:up-next', async (payload) => {
    forward('queue:up-next', payload);
  });
  strapi.log.info('[socket-bridge] registered');
}
