const BOT_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|embedly|quora link preview|pinterest|vkshare|w3c_validator|redditbot|applebot|whatsapp|flipboard|tumblr|telegram|baiduspider|yandex|sogou|exabot|semrush|ahrefs|mj12|dotbot|petalbot|dataforseo|headless|phantomjs|puppeteer|playwright|python-requests|^curl\/|^wget\/|axios\/|go-http-client|okhttp|java\/|libwww|scrapy|httpclient/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  return BOT_PATTERN.test(ua);
}
