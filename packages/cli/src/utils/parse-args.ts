interface ParsedPackage {
  name: string;
  version: string | null;
}

export function parseInstallArgs(args: string[]): ParsedPackage[] {
  const packages: ParsedPackage[] = [];

  for (const arg of args) {
    if (arg.startsWith('-')) continue;

    const parsed = parsePackageSpec(arg);
    if (parsed) {
      packages.push(parsed);
    }
  }

  return packages;
}

function parsePackageSpec(spec: string): ParsedPackage | null {
  if (!spec || spec.startsWith('-')) return null;

  if (spec.startsWith('@')) {
    const slashIndex = spec.indexOf('/');
    if (slashIndex === -1) return null;

    const rest = spec.slice(slashIndex + 1);
    const atIndex = rest.lastIndexOf('@');

    if (atIndex > 0) {
      const name = spec.slice(0, slashIndex + 1 + atIndex);
      const version = rest.slice(atIndex + 1);
      return { name, version };
    }

    return { name: spec, version: null };
  }

  const atIndex = spec.lastIndexOf('@');
  if (atIndex > 0) {
    return {
      name: spec.slice(0, atIndex),
      version: spec.slice(atIndex + 1),
    };
  }

  return { name: spec, version: null };
}
