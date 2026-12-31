import test from "node:test";
import assert from "node:assert/strict";
import { SITE_LANGUAGES, isSiteLanguage, isAdminPath, localizedPath } from "../src/lib/site-language.ts";

test("supports exactly the seven configured storefront languages", () => {
  assert.deepEqual(SITE_LANGUAGES, ["en", "es", "fr", "de", "it", "pt", "nl"]);
  for (const language of SITE_LANGUAGES) assert.equal(isSiteLanguage(language), true);
});

test("rejects unsupported, empty and non-string language values", () => {
  for (const value of ["zh", "EN", "", null, undefined, 7, {}, []]) {
    assert.equal(isSiteLanguage(value), false);
  }
});

test("uses the unprefixed route for Spanish and locale prefixes for other languages", () => {
  assert.equal(localizedPath("es", "/"), "/");
  assert.equal(localizedPath("es", "/shop/products"), "/shop/products");
  assert.equal(localizedPath("fr", "/"), "/fr");
  assert.equal(localizedPath("nl", "/shop/products"), "/nl/shop/products");
});

test("switching language replaces an existing locale prefix instead of nesting it", () => {
  assert.equal(localizedPath("de", "/fr/shop/item"), "/de/shop/item");
  assert.equal(localizedPath("es", "/en/account/orders"), "/account/orders");
  assert.equal(localizedPath("pt", "/nl/"), "/pt");
});

test("preserves non-locale route segments", () => {
  assert.equal(localizedPath("it", "/products/curly-hair-bundle"), "/it/products/curly-hair-bundle");
  assert.equal(localizedPath("en", "/admin/products"), "/en/admin/products");
});

test("keeps customer journeys localized while identifying admin routes separately", () => {
  for (const path of ["/cart", "/checkout", "/orders", "/account", "/appointments"]) {
    assert.equal(isAdminPath(path), false);
  }
  assert.equal(isAdminPath("/admin"), true);
  assert.equal(isAdminPath("/admin/products"), true);
  assert.equal(isAdminPath("/administrator"), false);
});
