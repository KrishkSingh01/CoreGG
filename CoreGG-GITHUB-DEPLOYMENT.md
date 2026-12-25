# CoreGG GitHub and Cloudflare Pages deployment

## Project root

Extract CoreGG-SEO-Optimized.zip into a new folder. The folder containing index.html, package.json, robots.txt and sitemap.xml is the repository root. Keep the existing asset and page folders in place. The archive excludes the local .git directory.

The root also contains _redirects and _headers. Shared styles and browser code live in css and js. Minecraft archives live under minecraft. Lore pages and their assets use the existing lore folders. The scripts folder contains the sitemap builder and local checks. Development notes and the manual submission script are kept in CoreGG-Old-Backups.zip outside the website.

## Local build

Install Node.js 20 or newer and Git. No third-party npm packages are required for the site build.

~~~powershell
npm run build
npm run check
node scripts/test-coregenshin-navigation.cjs
node scripts/test-minecraft-edition-archives.cjs
node scripts/test-lore-browser-runtime.cjs
~~~

For a local preview, serve the root with Python if installed.

~~~powershell
python -m http.server 8000
~~~

Open [localhost](http://localhost:8000/). Some clean URLs and routing rules behave differently on a basic local server than on Cloudflare Pages.

The build regenerates sitemap.xml and sitemap.txt. The dates in scripts/sitemap-lastmod.json are recorded dates. Update an entry when its page changes meaningfully. A newly discovered page without a recorded date omits lastmod.

## GitHub upload

1. Create a new repository or a review branch in your existing repository. Keep the production branch unchanged.
2. Upload the contents of the extracted root, including dotfiles and routing files. Avoid an extra enclosing folder.
3. If using Git locally, configure your own Git author identity, review the staged files, and commit on the review branch. The audit directory has an initialized local seo-audit branch name and staged files. It has no commit or remote.
4. Push only the review branch when you are ready. Review the changes before merging.

GitHub browser uploads accept up to 100 files at a time and 25 MiB per file. For this project, GitHub Desktop is easier. Extract CoreGG-SEO-Optimized.zip into a temporary folder, clone your existing repository, and create a review branch. Copy the extracted contents into the repository root. Remove the three retired development files from the review branch if present, review the changes, commit, and publish the branch. Open a pull request and check the Cloudflare preview before merging.

Do not upload the ZIP itself, the old backup archive, the audit evidence folder, or a .git directory.

## Cloudflare Pages

Use a preview deployment first. For a Git-connected Pages project, select the repository root, use npm run build as the build command and . as the output directory. There is no framework preset or separate dist folder. Check that the preview serves index.html, the sitemap, robots.txt, images, videos and both archive directories.

The build and static checks passed in a fresh Git index checkout. A Cloudflare preview build was not run. No Cloudflare settings or production branch settings were changed.

## Before a production release

- Review the canonical updates and retained cleanup candidates in the audit report.
- Check the preview on an Android device and desktop, including materials videos, navigation and lore search.
- Review live ad placement through the ad provider's approved process. See the AdSense readiness document.
- After owner approval and deployment, use Search Console to submit sitemap.xml. Inspect the homepage, builds, lore and Minecraft URLs. Review indexing errors and Google-selected canonicals, monitor Core Web Vitals, and track search performance.

## References

- [Cloudflare build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare static HTML deployment](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
