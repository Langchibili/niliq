"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config = ({ env }) => {
    const additionalOrigins = env('FRONTEND_ORIGINS', '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    return [
        'strapi::logger',
        'global::error-format',
        'global::request-context',
        'global::private-fields',
        'global::rate-limit',
        'strapi::errors',
        'strapi::security',
        {
            name: 'strapi::cors',
            config: {
                origin: [
                    'http://localhost:3014',
                    'http://127.0.0.1:3014',
                    'http://10.234.50.143:3014',
                    'http://172.29.80.1:3014',
                    ...additionalOrigins,
                ],
                headers: '*',
                methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
                credentials: true,
            },
        },
        'strapi::poweredBy',
        'strapi::query',
        {
            name: 'strapi::body',
            config: {
                jsonLimit: '1mb',
                formLimit: '56kb',
                textLimit: '1mb',
                formidable: {
                    maxFileSize: 10 * 1024 * 1024,
                    maxFiles: 3,
                },
            },
        },
        'strapi::session',
        'strapi::favicon',
        'strapi::public',
    ];
};
exports.default = config;
