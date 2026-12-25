# CoreGG rollback

The original MY WEBSITE folder was left untouched. The audit copy and ZIP are separate. No production deployment was made.

## Before publishing

Keep a copy of the current production commit and its Cloudflare Pages deployment identifier. Keep the original folder and record the active production branch. Review the preview before merging.

## If an approved release later causes problems

1. In Cloudflare Pages, identify the last known-good production deployment and use the available rollback option if appropriate for the project.
2. In GitHub, revert the release commit or merge a revert pull request on the production branch according to your normal workflow. Avoid rewriting shared history.
3. Confirm that the restored deployment serves the homepage, CoreGenshin builds and materials, lore, Minecraft guides and archives. Check images, videos, robots.txt and sitemap.xml.
4. If you used a deployment rollback, reconcile the Git branch before the next build so a later deployment does not reintroduce the change.

The original local folder can also be used as the source for a fresh restoration after review. Keep the audit copy for comparison.
