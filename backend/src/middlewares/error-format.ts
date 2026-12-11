export default () => async (
  ctx: {
    status?: number;
    body?: unknown;
  },
  next: () => Promise<void>,
) => {
  try {
    await next();
  } catch (error) {
    const known = error as { status?: number; statusCode?: number; message?: string };
    ctx.status = known.status ?? known.statusCode ?? 500;
    ctx.body = {
      error: {
        status: ctx.status,
        name: ctx.status === 500 ? 'InternalServerError' : 'RequestError',
        message: ctx.status === 500 ? 'An unexpected error occurred' : known.message ?? 'Request failed',
      },
    };
  }
};
