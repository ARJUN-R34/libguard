import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';

const MAX_CONTENT_LENGTH = 50_000;
const FETCH_TIMEOUT_MS = 10_000;

export interface ScrapedContent {
  title: string;
  textContent: string;
  byline: string | null;
  siteName: string | null;
}

export async function scrapeUrl(url: string): Promise<ScrapedContent> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'LibGuardBot/0.1 (supply-chain-security-research)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${url}`);
    }

    const html = await response.text();
    return extractReadableContent(html, url);
  } finally {
    clearTimeout(timeout);
  }
}

function extractReadableContent(html: string, url: string): ScrapedContent {
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document);
  const article = reader.parse();

  if (!article || !article.textContent) {
    throw new Error('Could not extract readable content from page');
  }

  let textContent = article.textContent.trim();

  if (textContent.length > MAX_CONTENT_LENGTH) {
    textContent = textContent.slice(0, MAX_CONTENT_LENGTH) + '\n\n[Content truncated]';
  }

  return {
    title: article.title ?? 'Untitled',
    textContent,
    byline: article.byline ?? null,
    siteName: article.siteName ?? null,
  };
}
