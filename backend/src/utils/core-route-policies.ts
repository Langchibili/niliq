export type CoreRouteAction = 'find' | 'findOne' | 'create' | 'update' | 'delete';

export type CoreRouteRoles = Record<CoreRouteAction, readonly string[]>;

type PolicyDefinition =
  | string
  | {
      name: string;
      config: object;
    };

function actionPolicy(
  roles: readonly string[] | null | undefined,
  additionalPolicies: readonly PolicyDefinition[] = [],
) {
  return {
    policies: [
      'global::not-revoked',
      { name: 'global::has-role', config: { roles: [...(roles ?? [])] } },
      ...additionalPolicies,
    ],
  };
}

export function coreRoutePolicies(
  roles: CoreRouteRoles,
  additionalPolicies: Partial<Record<CoreRouteAction, readonly PolicyDefinition[]>> = {},
) {
  return {
    find: actionPolicy(roles.find, additionalPolicies.find),
    findOne: actionPolicy(roles.findOne, additionalPolicies.findOne),
    create: actionPolicy(roles.create, additionalPolicies.create),
    update: actionPolicy(roles.update, additionalPolicies.update),
    delete: actionPolicy(roles.delete, additionalPolicies.delete),
  };
}
