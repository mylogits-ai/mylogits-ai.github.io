# Hosting proposal · no live changes

Use https://mylogits.com as the sole canonical origin. No project subpath. Public HTML, feeds, sitemap and absolute asset paths use the domain root. Serve 404.html at the root. The singular spelling should redirect permanently without masking. No registrar, account, DNS or certificate change was executed.

## Proposed sequence and records

1. Confirm ownership, recovery contacts and authoritative nameservers for both domains. Export existing zones and previous TTLs. Use Spaceship Advanced DNS only if authoritative there. Preserve email, TXT verification and DNSSEC. Review parking, forwarding, conflicting apex ALIAS, A and AAAA, www records and restrictive CAA. Do not create wildcard records. Resolve conflicts individually under change approval.
2. In the owner account or organization Pages settings, request verification of mylogits.com. Publish only the issued TXT value, verify and retain it. Reconcile the exact challenge name with the UI. Do not guess or reuse a token.
3. After separate authorizations for verified source, protected environment, GitHub Actions Pages source and first approved empty-site deployment, select mylogits.com in repository Pages custom domain settings before directing traffic. No repository CNAME file needed for Actions. Check for unintended exposure at the default URL before enabling.
4. Proposed TTL is 300 seconds if available, otherwise provider default. One address per record. The forwarding service manages its own DNS and certificate. Do not add conflicting A or CNAME records for the secondary domain.

| Zone | Host | Type | Value | TTL | Purpose |
| --- | --- | --- | --- | --- | --- |
| mylogits.com | _github-pages-challenge-mylogits-ai | TXT | Exact pending GitHub challenge | 300 | Ownership |
| mylogits.com | @ | A | 185.199.108.153 | 300 | Pages |
| mylogits.com | @ | A | 185.199.109.153 | 300 | Pages |
| mylogits.com | @ | A | 185.199.110.153 | 300 | Pages |
| mylogits.com | @ | A | 185.199.111.153 | 300 | Pages |
| mylogits.com | @ | AAAA | 2606:50c0:8000::153 | 300 | IPv6 |
| mylogits.com | @ | AAAA | 2606:50c0:8001::153 | 300 | IPv6 |
| mylogits.com | @ | AAAA | 2606:50c0:8002::153 | 300 | IPv6 |
| mylogits.com | @ | AAAA | 2606:50c0:8003::153 | 300 | IPv6 |
| mylogits.com | www | CNAME | mylogits-ai.github.io | 300 | Pages redirects to apex |
| mylogit.com | @ | Spaceship URL redirect | https://mylogits.com | managed | HTTP 301 with TLS |
| mylogit.com | www | Spaceship URL redirect | https://mylogits.com | managed | HTTP 301 with TLS |

Enable Enforce HTTPS after certificate issuance and DNS checks. Secondary redirects require actual HTTP forwarding. Spaceship documents SSL and 301 support but preservation of arbitrary suffixes and query strings needs verification. Test temporary 302 rules first. If suffixes are dropped, stop and seek approval for a TLS-capable redirect host returning 301 to the fixed canonical origin plus the original request URI. Never serve duplicate content.

## Live acceptance after authorization only

~~~sh
dig +short NS mylogits.com
dig +short NS mylogit.com
dig +short TXT _github-pages-challenge-mylogits-ai.mylogits.com
dig +short A mylogits.com
dig +short AAAA mylogits.com
dig +short CNAME www.mylogits.com
for host in mylogits.com www.mylogits.com mylogit.com www.mylogit.com; do
  openssl s_client -connect "$host:443" -servername "$host" -verify_hostname "$host" -verify_return_error </dev/null
  curl -sSIL --max-redirs 4 "https://$host/articles/?probe=1"
  curl -sSIL --max-redirs 4 "http://$host/categories/mathematics/"
done
~~~

Compare authoritative and recursive answers. Check certificate chain, expiry and all four names. Verify redirect destinations, status and query retention. Compare served files to the approved site inventory. Check homepage, all categories, listings, About, Research Lab, fonts, theme logos, feed and sitemap. Confirm a made-up path returns HTTP 404 with the custom page. Validate canonical, robots and index eligibility. Inspect mobile keyboard behavior, missing requests, mixed content and browser errors. Record observations privately. On failure suspend promotion, preserve the receipt and request authorization for rollback. Remove dangling DNS before decommissioning hosting.

Sources include [GitHub verification](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages), [GitHub records](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages), [Spaceship redirects](https://www.spaceship.com/blog/domain-updates/) and [Advanced DNS](https://www.spaceship.com/knowledgebase/set-up-dmarc-record-spacemail/).


## Milestone 4.3 sequence after independent acceptance

1. Repeat DNS and zone checks. Obtain separate approval for the GitHub-issued verification TXT and retain it. Never change mail or unrelated DNS.
2. Obtain explicit launch setup permission. Select GitHub Actions only, never legacy branch publishing. Confirm the custom domain in Pages settings before pointing production DNS. If the first deployment is needed to expose the settings, approve that exact deployment and its possible default-domain exposure separately first.
3. Run a fresh zero-article build. Confirm the protected job is waiting. Compare exact commit, source inventory, workflow, run, attempt, artifact ID, expiry, ZIP, TAR, site and protected receipt. Anant alone grants final deployment approval. Verify the returned deployment ID, success and served bytes before promotion.
4. Apply only approved canonical records. Wait for certificate coverage, enforce HTTPS and verify the four hosts with the tests above. Use Spaceship forwarding on the singular domain only after TLS and path/query checks. Check DNS from authoritative and recursive servers. Preserve the previous zone export for approved rollback.
5. Record smoke tests and obtain launch acceptance. Begin the inaugural editorial cycle only after launch, under the editorial approval and licensing rules. Do not treat launch as approval to publish an article.
