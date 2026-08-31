# SVN ships apps source without agent docs

WordPress.org deploy (`10up/action-wordpress-plugin-deploy`) uploads the working tree minus `.distignore`. We ship `apps/` JavaScript source in that tree so the public plugin matches what we build from, but we strip `*.md`, `/docs`, and `*.test.js` so contributor/agent explanations never land on plugins.svn. GitHub stays private; this ignore list is only for SVN. Pro is a different product: its release zip copies compiled `public/` output and omits `apps/` source entirely.
