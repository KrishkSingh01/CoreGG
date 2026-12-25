# CoreGG SEO audit report

## Scope and baseline

The original project remains in MY WEBSITE. All changes were made in the separate CoreGG-SEO-Audit directory. No deployment, DNS, Cloudflare settings, production branch or Google account was changed.

The original contained 541 files, 216 HTML files, 6 CSS files and 17 JavaScript files. Two HTML files are Google verification documents. The separate CoreGG-SEO-Audit-Evidence directory contains the original page, file, style and script inventories, content review, remote image and live URL checks, browser results and screenshots. The page inventory records each page's title, description, canonical, headings, links, images, structured data, language and robots directives.

## Original findings

- All 214 public pages had unique titles, descriptions and canonicals, one H1 and a viewport declaration. The two verification files intentionally lack page metadata. JSON-LD parsed successfully.
- Static HTML references resolved locally. Runtime tests were also performed because some references are constructed dynamically.
- All 214 live sitemap URLs returned HTTP 200 after redirects. Of these, 205 redirected first. The 203 lore URLs with HTML extensions redirected to extensionless paths and the two Minecraft archive URLs redirected to trailing-slash paths. Existing canonicals and sitemap entries use the earlier forms.
- The original sitemap builder used a fixed list. Newly added standalone pages could be missed.
- The Java and Bedrock archive pages lacked Open Graph titles.
- Of 62 distinct remote image URLs in HTML, 59 returned HTTP 200 and three returned HTTP 404. The missing images were Oak Sapling, Red Bed and Shield in the Minecraft guides.
- Five pages contained the existing al5sm.com advertising tag. No Google AdSense integration or ads.txt was present in the inspected site. Dynamic ad behavior was not tested.
- The privacy page includes a contact email. No separate contact, about or terms page was found.
- The homepage and archive landing pages have relatively little initial HTML text. Their interactive purpose makes word count an incomplete measure of quality. A shared caution appears in 203 lore pages. Review the usefulness and accuracy of individual entries manually.
- Two exact duplicate image groups were found. Their potential use by data-driven features remains unresolved.

## Changes applied

- Replaced the three broken remote image references in the Java and Bedrock guide HTML with matching local sprites. Added source attribution in minecraft-images/ASSET-SOURCES.txt.
- Added Open Graph and Twitter metadata to the Java and Bedrock archive pages.
- Extended the sitemap builder with discovery of public indexable HTML pages that declare matching self-canonicals. Hidden directories, scripts and noindex pages are excluded from discovery. The sitemap now uses the verified final URL forms. Existing routes and local links remain available.
- Preserved recorded modification dates in scripts/sitemap-lastmod.json. Dates for the four content or social metadata edits reflect their edit date. Canonical-only changes retain the recorded content dates. New pages without a recorded date omit lastmod until the owner records one. A clean checkout does not change every date.
- Added package.json and .gitignore for dependency-free build and check commands.
- Updated two stale test expectations from 198 records to retain the existing 203 lore records.
- Added this report, deployment, rollback and AdSense instructions and updated the README.

## Files preserved and cleanup

The original MY WEBSITE folder remains untouched. The audit copy removed three development-only files after checking local references and verifying SHA-256-matched recovery copies.

- LORE-OVERHAUL-PROGRESS.md contained historical work notes and was not referenced by the site.
- WEBSITE-OPTIMIZATION-PROGRESS.md contained historical work notes and was not referenced by the site.
- submit_sitemap.sh was a manual submission utility with no runtime references. It was never run.

The removed files and their checksum manifest are in CoreGG-Old-Backups.zip beside the audit directory. The archive also contains the older MY WEBSITE BACKUP folder. All 639 archived files were verified against their source files before the old folders were removed. No page, image, video, stylesheet, browser script or required attribution was removed.

The duplicate image groups are retained because the lore data and individual pages reference them. The two catalog covers are 6d133b14c3cb.webp and ba770f3a62d8.webp. The other group contains nod-krai.webp, song-of-the-welkin-moon.webp and three-moons.webp.

The largest website folder contains 80 files. Folder counts are direct file counts, excluding Git's internal metadata. Existing paths were preserved because no folder needed splitting.

## Validation results

- Passed the static audit of 216 HTML files, 214 indexable pages, 415 JSON-LD blocks and 3,963 local references. The sitemap contains 214 distinct URLs matching the existing canonicals. The XML was parsed successfully. The robots file allows crawling and names the sitemap.
- The HTML parser reported no parse errors for the 214 public pages. Two homepage cover images lack explicit width and height. Their existing presentation was preserved.
- Passed the CoreGenshin navigation, Minecraft edition archive and lore runtime checks.
- Every public page was also checked at 320, 390, 768 and 1366 pixels. All 856 local runs passed the response, page-error and horizontal-overflow checks. The two phone widths used touch emulation.
- A disposable checkout confirmed that a new indexable page enters the sitemap, a noindex page is excluded, and unknown modification dates are omitted.
- The ZIP was extracted into a fresh temporary folder. Its build, static audit and all three functional test scripts passed. The extracted sitemap contained 214 URLs.
- All 214 public HTML pages loaded in local Edge with no page exceptions or failed local HTTP responses during the observed load. External requests were blocked for this run.
- Eight representative pages were checked at 320, 360, 390, 430, 768, 1024, 1366 and 1920 pixels before and after. No horizontal overflow or page exceptions were recorded. Desktop and touch-emulated checks passed for the materials planner, lore search and interface picker, and Java archive search and selection.
- Screenshot comparisons at 390 and 1366 pixels showed no meaningful layout changes with external requests blocked. The first builds-page comparisons differed because remote images loaded inconsistently; a local-only comparison showed 0.012 percent changed pixels at 390 and zero at 1366. Original and audit build-page source files were unchanged.
- Local lab measurements used Edge with external requests blocked. The builds page showed a repeatable desktop layout shift of 0.26 attributed to the footer in both the original and audit copies. This pre-existing behavior was left unchanged to preserve the design. Other sampled runs recorded zero layout shift. The evidence contains LCP observations. These are single-machine lab samples and do not establish field Core Web Vitals or INP.
- A fresh Git index checkout passed the build, static audit and three functional test scripts. The local repository is initialized with the seo-audit branch name and changes staged. No commit was made because no Git author identity was configured. A full remote clone was not tested.

## Canonical follow-up

The audit copy now points the 203 lore canonicals to their observed extensionless destinations and the two Minecraft archive canonicals to their observed trailing-slash destinations. Matching Open Graph URLs and self-references in structured data were updated. The sitemap, recorded-date keys and lore generator use the same forms.

All 214 sitemap URLs exactly match the final URLs in the earlier live response check. The canonical regression test checks the sitemap, page canonicals and Open Graph URLs. A generated lore page was tested in a disposable checkout. The 203 lore pages were compared with the original after reversing the URL substitution and had no other text changes.

No redirect rules, page filenames, relative links, navigation or visual code were changed. No production deployment was made. The existing live site will remain unchanged until an owner chooses to deploy the audit copy.

The three development-only files were removed from the audit directory and backed up separately. Referenced duplicate images were preserved.

## Limits and follow-up

Actual Android hardware, Firefox and Safari were unavailable. Dynamic third-party ad placement, live ad behavior and Google approval were not tested. Google Rich Results Test, Search Console, PageSpeed Insights and Lighthouse were not run. JSON parsing does not establish eligibility for rich results. Field INP and real-user performance require production data.

A security-focused review and credential scan were not performed. The content inventory is not a factual verification of every article. Review originality, sources and current game details before publishing. No claims of Google approval or indexing are made.

After an approved deployment, use Search Console to submit https://coregg.pages.dev/sitemap.xml, inspect the homepage, builds, lore and Minecraft pages, review indexing and canonical selection, monitor Core Web Vitals and review search performance. See the deployment and AdSense documents for the remaining manual steps.

## References

- https://developers.google.com/search/docs
- https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- https://developers.google.com/search/docs/appearance/core-web-vitals
- https://support.google.com/adsense/answer/7299563
- https://support.google.com/adsense/answer/1346295
