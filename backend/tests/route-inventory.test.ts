import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiRoot = path.join(backendRoot, 'src', 'api');
const contract = fs.readFileSync(path.resolve(backendRoot, '..', 'docs', 'api-contract.md'), 'utf8');

function findRouteFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findRouteFiles(entryPath);
    return entry.isFile() && entry.name.endsWith('.ts') && entryPath.includes(`${path.sep}routes${path.sep}`)
      ? [entryPath]
      : [];
  });
}

function routeDeclarations(source: string) {
  return [...source.matchAll(
    /method:\s*['"]([^'"]+)['"],\s*path:\s*['"]([^'"]+)['"]/g,
  )];
}

test('every core CRUD route family is listed in the API contract', () => {
  const coreFiles = findRouteFiles(apiRoot).filter((file) =>
    fs.readFileSync(file, 'utf8').includes('coreRoutePolicies'),
  );
  assert.ok(coreFiles.length > 0);

  for (const routeFile of coreFiles) {
    const apiDirectory = path.dirname(path.dirname(routeFile));
    const apiName = path.basename(apiDirectory);
    const schemaPath = path.join(apiDirectory, 'content-types', apiName, 'schema.json');
    assert.ok(fs.existsSync(schemaPath), `Missing schema for ${routeFile}`);
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8')) as {
      info: { pluralName: string };
      kind?: 'collectionType' | 'singleType';
    };
    const collectionRoute = `/api/${schema.info.pluralName}`;
    if (schema.kind === 'singleType') {
      assert.ok(contract.includes(`GET/PUT ${collectionRoute}`), `Missing ${collectionRoute}`);
      continue;
    }
    assert.ok(contract.includes(`GET/POST ${collectionRoute}`), `Missing ${collectionRoute}`);
    assert.ok(
      contract.includes(`GET/PUT/DELETE ${collectionRoute}/:documentId`),
      `Missing ${collectionRoute}/:documentId`,
    );
  }
});

test('every custom route is documented and has an explicit policy', () => {
  const customFiles = findRouteFiles(apiRoot).filter(
    (file) => !fs.readFileSync(file, 'utf8').includes('coreRoutePolicies'),
  );
  const publicRoutes = new Map([
    ['/auth-flow/request-otp', 'global::public-otp'],
    ['/auth-flow/verify-otp', 'global::public-otp'],
    ['/auth-flow/sign-in/student', 'global::public-otp'],
    ['/auth-flow/sign-in/staff', 'global::public-otp'],
    ['/auth-flow/sign-in/queue-admin', 'global::public-otp'],
    ['/auth-flow/sign-in/borrowed-phone', 'global::public-otp'],
    ['/places/detect', 'global::public-place-detection'],
  ]);
  let declarationCount = 0;

  for (const routeFile of customFiles) {
    const source = fs.readFileSync(routeFile, 'utf8');
    const declarations = routeDeclarations(source);
    assert.ok(declarations.length > 0, `No custom route declarations found in ${routeFile}`);
    declarationCount += declarations.length;

    declarations.forEach((declaration, index) => {
      const method = declaration[1].toUpperCase();
      const routePath = declaration[2];
      const end = declarations[index + 1]?.index ?? source.length;
      const definition = source.slice(declaration.index, end);
      assert.doesNotMatch(definition, /auth:\s*true/, `Invalid Strapi auth config: ${method} ${routePath}`);
      assert.match(definition, /config:\s*\{[\s\S]*?policies:\s*\[/, `${method} ${routePath}`);
      assert.ok(
        contract.includes(`\`${method} /api${routePath}\``),
        `Undocumented route: ${method} /api${routePath}`,
      );

      if (/auth:\s*false/.test(definition)) {
        const expectedPolicy = publicRoutes.get(routePath);
        assert.ok(expectedPolicy, `Unexpected public route: ${routePath}`);
        assert.ok(definition.includes(expectedPolicy), `Unexpected policy for public route ${routePath}`);
      } else if (
        /auth:\s*\{[\s\S]*?strategies:\s*\[(?:['"]enrollment-token['"]|ENROLLMENT_AUTH_STRATEGY)\]/.test(
          definition,
        )
      ) {
        assert.match(definition, /global::enrollment-token/);
      } else {
        assert.match(definition, /global::not-revoked/);
      }
    });
  }

  assert.ok(declarationCount > 0);
});
