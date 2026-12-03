import { DefaultNamingStrategy } from 'typeorm';

/** Maps `fullName` -> `FullName` so columns match the PascalCase SQL Server schema in the plan. */
export class PascalColumnNamingStrategy extends DefaultNamingStrategy {
  columnName(
    propertyName: string,
    customName: string | undefined,
    embeddedPrefixes: string[],
  ): string {
    if (customName) return customName;
    const name = [...embeddedPrefixes, propertyName].join('_');
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
}
