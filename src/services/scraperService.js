const axios = require('axios');
const cheerio = require('cheerio');

const scrapePrice = async (url, selector) => {
  const { data } = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    timeout: 10000,
  });

  const $ = cheerio.load(data);
  const rawText = $(selector).first().text().trim();

  // Strip currency symbols, commas, whitespace — parse to float
  const cleaned = rawText.replace(/[^\d.]/g, '');
  const price = parseFloat(cleaned);

  if (isNaN(price)) throw new Error(`Could not parse price from selector "${selector}". Raw text: "${rawText}"`);

  return price;
};

module.exports = { scrapePrice };