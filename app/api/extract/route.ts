import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

function uniqueNonEmpty(items: string[]): string[] {
  return Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));
}

function makePrompt(data: any) {
  const { site, sections } = data;
  const lines: string[] = [];
  lines.push(
    `You are to produce a single, comprehensive master prompt that captures every function, feature, and named element of the target website from A to Z. Use the exact names and labels found on the site where possible. Strictly follow the structure below.`
  );
  lines.push('');
  lines.push('=== TARGET SITE ===');
  lines.push(`- URL: ${site.url || 'N/A'}`);
  lines.push(`- Title: ${site.title || 'N/A'}`);
  if (site.description) lines.push(`- Description: ${site.description}`);
  lines.push('');
  lines.push('=== OUTPUT REQUIREMENTS ===');
  lines.push('- List each feature/function with its exact on-site name in bold.');
  lines.push('- For each, add a one-line purpose and any key inputs/outputs.');
  lines.push('- Group related items (e.g., Navigation, Auth, Dashboard, Forms, Pricing, Footer).');
  lines.push('- Include all headings, primary buttons, menu items, forms, and CTAs detected.');
  lines.push('- Keep it compact but exhaustive; prioritize user-visible functions and flows.');
  lines.push('');
  lines.push('=== DETECTED ELEMENTS (REFERENCE) ===');
  for (const sec of sections) {
    if (!sec.items?.length) continue;
    lines.push(`- ${sec.name}:`);
    for (const it of sec.items) lines.push(`  - ${it}`);
  }
  lines.push('');
  lines.push('=== DELIVERABLE ===');
  lines.push('Produce a single prompt that enumerates all features from A to Z, grouped logically, with the exact names as they appear on the site. Include an ?END-TO-END USER FLOWS? section for major journeys (e.g., onboarding, checkout). Finish with a concise glossary of key terms as used on the site.');
  return lines.join('\n');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const url: string | undefined = body.url;
    const pastedHtml: string | undefined = body.html;

    let html = pastedHtml || '';
    let finalUrl = url || '';

    if (!html && url) {
      try {
        const res = await fetch(url, {
          headers: {
            'user-agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
        html = await res.text();
        finalUrl = res.url || url;
      } catch (e) {
        // Fall back to requiring pasted HTML
      }
    }

    if (!html) {
      return NextResponse.json(
        { error: 'Provide a URL that is fetchable or paste HTML/content.' },
        { status: 400 }
      );
    }

    const $ = cheerio.load(html);

    const title = ($('title').first().text() || '').trim();
    const description = ($('meta[name="description"]').attr('content') || '').trim();

    const headings = uniqueNonEmpty(
      ['h1','h2','h3','h4','h5','h6']
        .flatMap((h) => $(h).toArray().map((el) => $(el).text()))
    );

    const navItems = uniqueNonEmpty(
      [
        $('nav a'),
        $('header a'),
        $('a[role="menuitem"]'),
      ]
        .flatMap((sel) => sel.toArray().map((el) => $(el).text()))
        .concat(
          $('a').toArray().map((el) => $(el).attr('aria-label') || '')
        )
    );

    const buttons = uniqueNonEmpty(
      $('button, [role="button"], a.button, a.btn')
        .toArray()
        .flatMap((el) => [
          $(el).text(),
          $(el).attr('aria-label') || '',
          $(el).attr('title') || '',
        ])
    );

    const forms = uniqueNonEmpty(
      $('form').toArray().map((form) => {
        const inputs = $(form)
          .find('input, select, textarea, button[type="submit"]')
          .toArray()
          .map((el) => {
            const labelText = $(el).attr('aria-label') || $(el).attr('placeholder') || $(el).attr('name') || $(el).attr('id') || $(el).attr('value') || '';
            return labelText;
          })
          .filter(Boolean);
        const formName = ($(form).attr('name') || $(form).attr('id') || $(form).attr('aria-label') || 'Form').trim();
        return `${formName}: ${inputs.filter(Boolean).join(', ')}`;
      })
    );

    const pricing = uniqueNonEmpty(
      $('.pricing, [class*="pricing"], [id*="pricing"]').toArray().map((el) => $(el).text())
    );

    const footers = uniqueNonEmpty(
      $('footer a, footer button').toArray().map((el) => $(el).text())
    );

    const sections = [
      { name: 'Headings', items: headings },
      { name: 'Navigation', items: navItems },
      { name: 'Primary Buttons & CTAs', items: buttons },
      { name: 'Forms & Fields', items: forms },
      { name: 'Pricing Content', items: pricing },
      { name: 'Footer Links & Actions', items: footers },
    ];

    const data = {
      site: { url: finalUrl, title, description },
      sections,
    };

    const prompt = makePrompt(data);

    return NextResponse.json({ prompt, extracted: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Unexpected error' }, { status: 500 });
  }
}
