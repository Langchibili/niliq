import type { Core } from '@strapi/strapi';
import { registerUserLifecycles } from '../../utils/user-lifecycle';

type UsersPermissionsPlugin = {
  register?: (options: { strapi: Core.Strapi }) => unknown;
};

export default (plugin: UsersPermissionsPlugin) => {
  const originalRegister = plugin.register;
  plugin.register = async (options: { strapi: Core.Strapi }) => {
    if (typeof originalRegister === 'function') {
      await originalRegister(options);
    }
    registerUserLifecycles(options.strapi);
  };
  return plugin;
};
