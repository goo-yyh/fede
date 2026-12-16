/** A matching count during a media transition can disappear on the next frame.
 * Wait for two consecutive consistent samples, including negative assertions. */
export async function assertPreview(frame, checks) {
  for (const [index, { selector, click, text, count }] of checks.entries()) {
    const locator = frame.locator(selector);
    if (click) {
      await locator.click({ timeout: 5000 });
      continue;
    }
    const deadline = Date.now() + 5000;
    let matches = 0;
    while (matches < 2) {
      const observed =
        count !== undefined
          ? await locator.count()
          : await locator.filter({ visible: true }).allTextContents();
      const pass =
        typeof observed === 'number'
          ? observed === count
          : observed.some((value) => value.includes(text));
      matches = pass ? matches + 1 : 0;
      if (matches === 2) break;
      if (Date.now() >= deadline)
        throw new Error(`check ${index + 1} failed: ${selector} (${count ?? text})`);
      await new Promise((resolve) => setTimeout(resolve, 35));
    }
  }
}
