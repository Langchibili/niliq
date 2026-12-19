import type { Schema, Struct } from '@strapi/strapi';

export interface QueueRequirement extends Struct.ComponentSchema {
  collectionName: 'components_queue_requirements';
  info: {
    description: 'Informational item a student should bring to be served';
    displayName: 'Requirement';
  };
  attributes: {
    order: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    text: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 100;
        minLength: 1;
      }>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'queue.requirement': QueueRequirement;
    }
  }
}
