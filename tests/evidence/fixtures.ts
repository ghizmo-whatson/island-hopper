import fs from 'node:fs';
import path from 'node:path';
import { expect, test as base, type Locator, type Page, type TestInfo } from '@playwright/test';

// Where evidence goes: .verification/issue-<n>/ for tests/evidence/issue-<n>.spec.ts,
// and test-results/evidence-example/ for anything else (such as example.spec.ts).
function evidenceFolder(testInfo: TestInfo) {
  const root = path.dirname(testInfo.config.configFile ?? process.cwd());
  const match = /^issue-(\d+)\.spec\.ts$/.exec(path.basename(testInfo.file));
  return match
    ? path.join(root, '.verification', `issue-${match[1]}`)
    : path.join(root, 'test-results', 'evidence-example');
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const CAPTION_ID = 'evidence-caption';
const HIGHLIGHT_ATTRIBUTE = 'data-evidence-highlight';
const HIGHLIGHT_MS = 500;
const SHOT_MS = 1_500;

async function clearHighlight(page: Page) {
  await page.evaluate((attribute) => {
    const previous = document.querySelector<HTMLElement>(`[${attribute}]`);
    if (!previous) return;
    previous.style.outline = '';
    previous.style.outlineOffset = '';
    previous.removeAttribute(attribute);
  }, HIGHLIGHT_ATTRIBUTE);
}

// Keep the proof below the caption. For a tall panel, show its heading and map first.
async function frameTarget(target: Locator) {
  await target.evaluate((element, id) => {
    const top = (document.getElementById(id)?.offsetHeight ?? 0) + 8;
    // Measure a sticky panel at its natural position before centring it.
    if (getComputedStyle(element).position === 'sticky' && element.getBoundingClientRect().top < top) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    const box = element.getBoundingClientRect();
    // Keep an open confirmation in view alongside the highlighted value when possible.
    const dialog = document.activeElement?.closest('[role="dialog"], [role="alertdialog"]');
    const bottom = Math.max(box.bottom, dialog?.getBoundingClientRect().bottom ?? 0);
    if (box.top >= top && bottom <= innerHeight - 8) return;
    const space = innerHeight - top - 8;
    const offset = top + Math.max(0, (space - (bottom - box.top)) / 2);
    window.scrollBy({ top: box.top - offset, behavior: 'instant' });
  }, CAPTION_ID);
}

type Evidence = {
  /** Saves a full-page screenshot as screenshots/<name>-<desktop|small-screen>.png. */
  shot: (name: string) => Promise<void>;
  /** Labels the next shot in both the video and the full-page PNG. Pass '' to clear it. */
  caption: (text: string) => Promise<void>;
  /** Outlines an element until the next highlight or caption. */
  highlight: (target: Locator) => Promise<void>;
  saveVideo: void;
};

// Playwright's fixture callback is named `provide` here, not `use`, so the React hooks
// lint rule doesn't mistake it for React's use().
export const test = base.extend<Evidence>({
  shot: async ({ page }, provide, testInfo) => {
    const folder = path.join(evidenceFolder(testInfo), 'screenshots');
    await provide(async (name) => {
      // A reset can leave the old target empty or off screen. Recheck at capture time.
      const marked = page.locator(`[${HIGHLIGHT_ATTRIBUTE}]`);
      const trip = page.getByRole('region', { name: 'My Trip' });
      if (await marked.isVisible()) await frameTarget(marked);
      else if (await trip.isVisible()) await frameTarget(trip);
      await page.screenshot({
        path: path.join(folder, `${slug(name)}-${testInfo.project.name}.png`),
        fullPage: true,
        // A second shot can reuse a caption that's already pinned to the viewport.
        style: `#${CAPTION_ID} { position: static !important; }`,
      });
      const text = await page.evaluate((id) => {
        const banner = document.getElementById(id);
        if (!banner || banner.hidden) return '';
        // Pin only after the camera and screenshot are ready, so the label never flashes over the wrong scene.
        banner.style.position = 'sticky';
        return banner.innerText;
      }, CAPTION_ID);
      // Hold the composed frame before the next action or the end of the video.
      const readingTime = Math.min(4_000, Math.max(2_000, text.length * 70));
      await page.waitForTimeout(text ? readingTime : SHOT_MS);
    });
  },

  caption: async ({ page }, provide) => {
    await provide(async (text) => {
      await clearHighlight(page);
      await page.evaluate(
        ({ id, text }) => {
          const banner = document.getElementById(id) ?? document.createElement('div');
          if (!banner.isConnected) {
            banner.id = id;
            banner.setAttribute('aria-hidden', 'true');
            document.body.prepend(banner);
            // Drop stale captions as soon as the viewer sees the next action.
            const clear = () => {
              banner.hidden = true;
            };
            document.addEventListener('click', clear, true);
            document.addEventListener('keydown', clear, true);
          }
          banner.hidden = !text;
          banner.textContent = text;
          Object.assign(banner.style, {
            position: 'static',
            top: '0',
            zIndex: '2147483647',
            padding: '6px 12px',
            background: '#111827',
            color: '#fff',
            font: '600 15px/1.35 system-ui, sans-serif',
            textAlign: 'center',
            pointerEvents: 'none',
          });
        },
        { id: CAPTION_ID, text },
      );
    });
  },

  highlight: async ({ page }, provide) => {
    await provide(async (target) => {
      await clearHighlight(page);
      await page.evaluate((id) => {
        const banner = document.getElementById(id);
        if (banner?.style.position === 'sticky') banner.hidden = true;
      }, CAPTION_ID);
      await frameTarget(target);
      await target.evaluate((element, attribute) => {
        (element as HTMLElement).style.outline = '4px solid #f59e0b';
        (element as HTMLElement).style.outlineOffset = '3px';
        element.setAttribute(attribute, '');
      }, HIGHLIGHT_ATTRIBUTE);
      await page.waitForTimeout(HIGHLIGHT_MS);
    });
  },

  // Saves each walkthrough's video as video/<test title>-<desktop|small-screen>.webm.
  saveVideo: [
    async ({ page }, provide, testInfo) => {
      await provide();
      const video = page.video();
      if (!video) return;
      await page.context().close(); // the video is only complete once the page closes
      const folder = path.join(evidenceFolder(testInfo), 'video');
      fs.mkdirSync(folder, { recursive: true });
      await video.saveAs(path.join(folder, `${slug(testInfo.title)}-${testInfo.project.name}.webm`));
    },
    { auto: true },
  ],
});

export { expect };
