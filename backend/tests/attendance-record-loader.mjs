export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@strapi/strapi') {
    return {
      url:
        'data:text/javascript,' +
        encodeURIComponent(`export const factories = {
          createCoreService: (_uid, factory) => factory,
          createCoreController: (_uid, extend) => (params) => {
            const controller = extend(params);
            Object.setPrototypeOf(controller, {
              create: async (ctx) => ({ data: ctx.request.body.data }),
              update: async (ctx) => ({ data: ctx.request.body.data }),
              delete: async (ctx) => ({ data: ctx.request.body.data }),
              find: async (ctx) => ctx.findResponse,
              findOne: async (ctx) => ctx.findOneResponse,
            });
            return controller;
          },
        };`),
      shortCircuit: true,
    };
  }
  if (specifier.startsWith('.') && !/\.[^/]+$/.test(specifier)) {
    return nextResolve(specifier + '.ts', context);
  }
  return nextResolve(specifier, context);
}
