type EnrollmentContext = {
  state: {
    auth?: { strategy?: { name?: string }; credentials?: unknown };
    enrollment?: { id?: number; documentId?: string };
  };
};

export default (ctx: EnrollmentContext) =>
  ctx.state.auth?.strategy?.name === 'enrollment-token' &&
  typeof ctx.state.auth.credentials === 'object' &&
  ctx.state.auth.credentials !== null &&
  typeof ctx.state.enrollment?.id === 'number' &&
  typeof ctx.state.enrollment.documentId === 'string';
