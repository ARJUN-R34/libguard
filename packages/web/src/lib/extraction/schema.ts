import { z } from 'zod';

export const ExtractionSchema = z.object({
  packages: z.array(
    z.object({
      name: z.string().describe('Exact npm package name'),
      affectedVersions: z
        .array(z.string())
        .describe('Specific version numbers from the article (e.g. ["3.3.6", "1.0.0"]) or semver ranges (e.g. [">=1.0.0 <1.0.6"]). Use ["*"] ONLY for entirely malicious packages like typosquats where all versions are bad.'),
      category: z.enum([
        'malicious',
        'compromised',
        'typosquat',
        'protestware',
        'cve',
      ]),
      severity: z.enum(['low', 'medium', 'high', 'critical']),
      title: z.string().max(200).describe('Short advisory title'),
      summary: z.string().max(500).describe('What the attack does'),
      evidenceQuote: z
        .string()
        .describe('Verbatim quote from article proving this extraction'),
    }),
  ),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe('How confident the extraction is correct'),
  articleType: z.enum([
    'security_advisory',
    'blog_post',
    'incident_report',
    'news_article',
    'social_media',
    'other',
  ]),
});

export type ExtractionResult = z.infer<typeof ExtractionSchema>;
