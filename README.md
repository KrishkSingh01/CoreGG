# CoreGG

CoreGG is a static gaming site with CoreGenshin character guides and materials planning, a source-linked Genshin lore archive, and Minecraft guides and version archives.

## Project layout

- Root HTML files provide the main pages and privacy policy.
- css and js contain shared styles, browser behavior and lore data.
- Minecraft archives and local datasets live under minecraft.
- Existing genshin-materials and media folders contain character artwork and videos.
- Lore entry, catalog, record, preview and brand folders contain the standalone pages and credited artwork.
- scripts contains the sitemap builder and local validation scripts.

## Local preview and checks

Install Node.js 20 or newer. The build requires no npm dependencies.

~~~powershell
npm run build
npm run check
node scripts/test-coregenshin-navigation.cjs
node scripts/test-minecraft-edition-archives.cjs
node scripts/test-lore-browser-runtime.cjs
python -m http.server 8000
~~~

Open [localhost](http://localhost:8000/) for the preview. The check also verifies canonical and Open Graph URLs against the sitemap. The sitemap builder discovers indexable HTML with matching self-canonicals. Recorded modification dates are maintained in scripts/sitemap-lastmod.json.

## Deployment and advertising

See CoreGG-GITHUB-DEPLOYMENT.md for GitHub and Cloudflare Pages instructions. See CoreGG-ADSENSE-READINESS.md for advertising configuration and the manual review checklist. The existing advertising integration is preserved.

## Credits and affiliation

HoYoverse owns Genshin Impact and its original game content. Lore sources and image credits are provided in the guides and lore-attribution.txt. Minecraft names and game content belong to Mojang Studios and Microsoft. Individual guides list image sources and attributions.

CoreGG and CoreGenshin are independent fan projects. They are not affiliated with or endorsed by HoYoverse or COGNOSPHERE PTE. LTD. The Minecraft guides are not official Minecraft products and are not affiliated with or endorsed by Mojang Studios or Microsoft.
