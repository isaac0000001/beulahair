# Beulahairs AI SEO assistant

The admin product editor includes an optional AI SEO research assistant for Beulahairs’ European market. Its target research languages are English, Spanish, French, German, Italian, Portuguese and Dutch. It should examine relevant country and language variations across Europe, label country-specific evidence, and never treat one country as the whole market.

## Configuration

1. Create an OpenAI API key in the OpenAI developer platform.
2. In Vercel, open the Beulahairs project → Settings → Environment Variables.
3. Add `OPENAI_API_KEY` as a secret for Preview and Production.
4. Optionally set `OPENAI_SEO_MODEL` (defaults to `gpt-6.3-astra`).
5. Redeploy after adding or changing environment variables.

Never place the key in source code, the browser, GitHub, or a chat message.

## What it does

- Uses the OpenAI Responses API with web search to review current public search results across the seven supported languages: English, Spanish, French, German, Italian, Portuguese and Dutch.
- Suggests primary, related and long-tail keyword ideas plus reviewed product copy, titles, meta descriptions and image alt text in all seven supported languages.
- Returns source links surfaced by the web-search tool.
- Keeps suggestions in the admin editor until an administrator applies and saves them.
- Stores optional SEO overrides separately from the factual product descriptions used by the product page's structured Product data and Google Merchant feed.

## Important research limitations

Web search supports qualitative research into wording, intent, and public competitor/category pages across Europe and its relevant language markets. Europe is not one uniform search, language, currency, or regulatory market; country-specific findings should be labelled. Web search does **not** provide verified monthly search volumes, keyword difficulty, CPC, or ranking forecasts. Those metrics require a dedicated keyword-data provider (for example, Google Ads Keyword Planner access). The assistant must not invent those values.

AI output must be reviewed for factual accuracy. Do not publish product attributes that were not entered by the administrator. SEO suggestions do not guarantee indexing, rankings, sales, or Merchant Center approval.

## Database migration

Run `database/migrations/013_product_seo_metadata.sql` against the Beulahairs PostgreSQL database before using the updated admin product API. The migration is safe to run more than once.
