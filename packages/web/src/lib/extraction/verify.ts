const NPM_REGISTRY_URL = 'https://registry.npmjs.org';

interface VerificationResult {
  exists: boolean;
  validVersions: string[];
  invalidVersions: string[];
}

export async function verifyPackageOnNpm(
  name: string,
  versions: string[],
): Promise<VerificationResult> {
  try {
    const response = await fetch(`${NPM_REGISTRY_URL}/${encodeURIComponent(name)}`, {
      headers: { Accept: 'application/json' },
    });

    if (response.status === 404) {
      return { exists: false, validVersions: [], invalidVersions: versions };
    }

    if (!response.ok) {
      throw new Error(`npm registry returned ${response.status}`);
    }

    const data = await response.json();
    const registryVersions = new Set(Object.keys(data.versions ?? {}));

    const validVersions: string[] = [];
    const invalidVersions: string[] = [];

    for (const version of versions) {
      if (version === '*' || registryVersions.has(version)) {
        validVersions.push(version);
      } else {
        invalidVersions.push(version);
      }
    }

    return { exists: true, validVersions, invalidVersions };
  } catch (error) {
    // On network error, don't block — assume valid and let moderator verify
    return { exists: true, validVersions: versions, invalidVersions: [] };
  }
}
