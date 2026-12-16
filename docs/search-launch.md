# StudySpark search operations

The canonical origin is https://studysparkedu.com. Keep the www redirect and test it with a guide path and a query string. Never redirect the old Vercel hostname globally until authentication and payment callbacks have migrated.

## Release tests

Use Node 22.18+ with Corepack and the pinned pnpm version. Run these commands from the repository root.

    pnpm install --frozen-lockfile
    pnpm test
    pnpm build
    node scripts/seo-check.mjs
    node scripts/seo-check.mjs --live

The local check invokes the compiled Vercel function without browser JavaScript. Live mode checks the published sitemap and robots file first. An old sitemap indicates that production is behind the branch or an edge cache is stale. Inspect the current Vercel deployment SHA before changing DNS.

After adding a guide to src/lib/guides.ts run node scripts/seo-check.mjs --write and commit public/sitemap.xml. Give each guide original examples, a checked solution and one actionable revision exercise. Do not publish protected papers, answer keys or student information. Pair translations only when they cover equivalent content. BEPC and GCE O Level are distinct guides.

## Discovery and measurement

1. Verify the studysparkedu.com domain property in Google Search Console with the exact Google-issued TXT token at @. Preserve existing TXT, A, CNAME and mail records. Retain the verification record. Import the verified property into Bing Webmaster Tools if authorized.
2. Submit https://studysparkedu.com/sitemap.xml once the live check passes. Inspect /, /fr, both pricing pages and one guide in each language. Compare the rendered text and Google-selected canonical with the declared canonical. Test the homepage and guides with Rich Results Test and Schema.org Validator. A valid graph does not guarantee a rich result.
3. Check exclusions for sign-in, dashboard and missing guides. Never rely on robots directives for access control. Test authorization separately with a signed-out browser. Investigate any indexed learner URLs immediately.
4. Baseline Search Console clicks, impressions, CTR and average position by landing page, country and device. Separate brand queries from generic exam queries. Compare complete 28-day windows and account for exam season. Review mobile field data at the 75th percentile for LCP, INP and CLS. If data is insufficient, record mobile lab results separately.
5. Track guide_start by exam slug in Vercel Analytics where custom events are supported. It measures a click into onboarding, not a completed registration or organic attribution. Compare with aggregate onboarding_complete. Never append email, tokens or student identifiers to URLs.
6. Each month, use real impression data to select a subject for a new worked lesson. Start with GCE maths, physics or biology and BEPC maths or French if demand supports them. Link from the relevant guide, add a return link and review the solution before release. Improve existing pages when queries overlap.
