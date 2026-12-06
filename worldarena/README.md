# World Arena portal
Static, isolated homepage for worldarena.games and www.worldarena.games. Both game destinations are explicit: https://flags.worldarena.games/ and https://capital.worldarena.games/.

30 languages, 3 real countries, licensed city photography, separate phone composition, reduced motion, keyboard controls and meaningful country/game selectors. Authored with nateherkai/scroll-craft; original engine copied without edits. Existing Flags privacy-policy.html, terms-of-use.html and app-ads.txt were preserved byte-for-byte from the current public host on 2026-10-14. They remain the existing Flags policies, not newly approved Capitals legal text.

## Preview
Run a local HTTP server with public as its root. Current preview http://127.0.0.1:3110/?lang=ru. Source public/index.html, public/style.css, public/app.js, public/locales.json.

## Publish
On this Mac run:

bash "/Users/spilberg/Flags.World 08.04.2026/worldarena/deploy-worldarena.sh"

The installer creates /var/www/worldarena-hub and an independent worldarena-hub nginx virtual host, checks nginx, then reloads it. Both game virtual hosts remain untouched. Existing portal files are backed up to /var/backups/worldarena-hub-<timestamp>. An unexpected existing worldarena.games virtual host stops installation without changes rather than guessing its ownership.

## DNS: simplest route, keep current hosting DNS
Authoritative NS on 2026-10-14: ns16.inhostedns.com, ns26.inhostedns.net, ns36.inhostedns.org. Current root IPv4: 51.222.43.200.

In the current hosting DNS editor, change ONLY the website records:

| Type | Name | Value | TTL |
| A | @ | 157.230.11.51 | 600 |
| CNAME | www | worldarena.games. | 600 |

If www already has an A record, edit it to 157.230.11.51 instead of creating a conflicting CNAME. Inspect root/www AAAA records: an old IPv6 destination can still take visitors to the old host; update to the new server's verified IPv6 or remove only that obsolete website AAAA record. Preserve MX/TXT and the existing child NS delegations for flags and capital to DigitalOcean. Do not enable HTTP URL forwarding. No DigitalOcean DNS change is required with these authoritative NS retained.

## Optional: migrate ALL root DNS to DigitalOcean
Create the zone worldarena.games under Networking > Domains. Before changing registrar nameservers, copy ALL existing DNS records, including mail MX/TXT/SPF/DKIM/DMARC, CAA and subdomain delegations. Set A @ 157.230.11.51 and CNAME www worldarena.games. TTL600. Preserve NS delegations for flags and capital to ns1.digitalocean.com, ns2.digitalocean.com, ns3.digitalocean.com because these subdomains have their own DigitalOcean zones. Only then change registrar nameservers to those three. Do not perform a nameserver migration with an incomplete zone.

## HTTPS
After root and www resolve to 157.230.11.51, on the server run:

certbot --nginx -d worldarena.games -d www.worldarena.games

Select HTTPS redirect if asked. Then verify root, www, both game hosts, existing legal pages and app-ads.txt. Do not restart/upgrade the server to publish this static page.

## Verification
Browser/IAB desktop and phone checks. Scroll Craft headless harness: desktop1440x900, phone390x844, compact360x640/reduced motion. Screens and reports: ../scrollcraft/builds/worldarena-hub/qa. Functional verification covers all30 languages, no phone horizontal overflow, real country switch, selected game, real navigation to Capitals. No real-phone touch session was performed. Public deployment remains pending the user's password-only server login and DNS switch.
