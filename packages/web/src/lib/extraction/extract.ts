import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { ExtractionSchema, type ExtractionResult } from './schema';

const MAX_CHUNK_LENGTH = 12000;

const SYSTEM_PROMPT = `You are a security researcher extracting a structured list of ALL compromised/malicious npm packages from an article.

Your job is to extract EVERY package mentioned with its EXACT compromised version numbers.

Rules:
1. Extract ALL packages explicitly named — do NOT stop early or summarize
2. For each package, extract the EXACT version numbers listed (e.g., "0.5.0, 0.6.0" → ["0.5.0", "0.6.0"])
3. If a table, CSV, or list contains package-version pairs, extract EVERY row
4. Only use ["*"] if the package itself is entirely malicious (typosquat/name-squat) with no specific versions listed
5. The evidenceQuote should be a short verbatim snippet proving the package is compromised
6. If the article is not about npm supply-chain attacks, return an empty packages array
7. Confidence scoring:
   - 1.0: Article has explicit package + version list
   - 0.9: Versions clearly stated in prose
   - 0.8: Versions implied from context
   - 0.6: Ambiguous

CRITICAL: Do NOT skip packages. If the article lists 300 packages, extract all 300. Do NOT summarize with "and N more".`;

function splitIntoChunks(text: string, maxLength: number): string[] {
  if (text.length <= maxLength) return [text];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= maxLength) {
      chunks.push(remaining);
      break;
    }

    let splitAt = remaining.lastIndexOf('\n', maxLength);
    if (splitAt < maxLength * 0.5) {
      splitAt = remaining.lastIndexOf(' ', maxLength);
    }
    if (splitAt < maxLength * 0.5) {
      splitAt = maxLength;
    }

    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt);
  }

  return chunks;
}

function mergeResults(results: ExtractionResult[]): ExtractionResult {
  const packageMap = new Map<string, ExtractionResult['packages'][number]>();

  let maxConfidence = 0;
  let articleType: ExtractionResult['articleType'] = 'other';

  for (const result of results) {
    if (result.confidence > maxConfidence) {
      maxConfidence = result.confidence;
      articleType = result.articleType;
    }

    for (const pkg of result.packages) {
      const existing = packageMap.get(pkg.name);
      if (existing) {
        const merged = new Set([...existing.affectedVersions, ...pkg.affectedVersions]);
        existing.affectedVersions = [...merged];
      } else {
        packageMap.set(pkg.name, { ...pkg });
      }
    }
  }

  return {
    packages: [...packageMap.values()],
    confidence: maxConfidence,
    articleType,
  };
}

export async function extractAdvisories(
  textContent: string,
  articleTitle: string,
): Promise<ExtractionResult> {
  const chunks = splitIntoChunks(textContent, MAX_CHUNK_LENGTH);

  if (chunks.length === 1) {
    const { object } = await generateObject({
      model: openai('gpt-4o'),
      schema: ExtractionSchema,
      system: SYSTEM_PROMPT,
      prompt: `Article title: ${articleTitle}\n\nArticle content:\n${chunks[0]}`,
      temperature: 0,
    });
    return object;
  }

  const results: ExtractionResult[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunkPrompt = `Article title: ${articleTitle}
Part ${i + 1} of ${chunks.length} — extract ALL packages from this section.
If this section contains a package list/table, extract EVERY entry with exact versions.

Content:\n${chunks[i]}`;

    const { object } = await generateObject({
      model: openai('gpt-4o'),
      schema: ExtractionSchema,
      system: SYSTEM_PROMPT,
      prompt: chunkPrompt,
      temperature: 0,
    });

    results.push(object);
  }

  return mergeResults(results);
}
