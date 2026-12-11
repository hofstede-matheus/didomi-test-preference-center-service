import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DomainError } from '../../../../shared/helpers/errors';
import { DomainErrorToHttpExceptionFilter } from './domain-error-to-http-exception.filter';

const allowed = new Set([401, 403, 404, 409, 422]);

function errorFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...errorFiles(full));
      continue;
    }
    if (!entry.name.endsWith('.ts') || entry.name.endsWith('.spec.ts')) {
      continue;
    }
    if (full.includes(`${sep}domain${sep}errors${sep}`)) found.push(full);
  }
  return found;
}

function isDomainErrorClass(
  value: unknown,
): value is new (
  message: string,
) => DomainError {
  return typeof value === 'function' && value.prototype instanceof DomainError;
}

describe('DomainErrorToHttpExceptionFilter', () => {
  it('maps every domain error to an allowed status', async () => {
    const srcRoot = join(__dirname, '../../../../..');
    const classes: (new (message: string) => DomainError)[] = [];

    for (const file of errorFiles(srcRoot)) {
      let specifier = relative(__dirname, file).replace(/\.ts$/, '');
      if (!specifier.startsWith('.')) specifier = `.${sep}${specifier}`;
      const imported = (await import(specifier)) as Record<string, unknown>;
      for (const value of Object.values(imported)) {
        if (isDomainErrorClass(value)) classes.push(value);
      }
    }

    expect(classes.length).toBeGreaterThan(0);

    const filter = new DomainErrorToHttpExceptionFilter();
    for (const ErrorClass of classes) {
      const statuses: number[] = [];
      filter.catch(new ErrorClass('value'), {
        switchToHttp: () => ({
          getResponse: () => ({
            status(code: number) {
              statuses.push(code);
              return this;
            },
            json() {
              return this;
            },
          }),
        }),
        getArgs: () => [{ method: 'GET', originalUrl: '/test' }],
      } as never);
      expect(allowed.has(statuses[0])).toBe(true);
    }
  });
});
