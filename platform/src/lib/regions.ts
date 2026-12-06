// Country names for ISO region codes. Pure, safe for client and server.
//
// Browsers ship no Sorani/Kurmanji data and fall back to English, while Node has full ICU.
// Server-rendered pages should compute names on the server and pass them to client
// components, so the HTML and the hydrated page agree (and Kurdish readers get Kurdish names).

/** Localized country name for an ISO code; free-text names (e.g. from the importer) pass through. */
export function regionName(code: string, locale: string): string {
  if (!/^(?:[A-Za-z]{2}|\d{3})$/.test(code)) return code;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}
