# The site on AWS

`server.mjs` runs `worker/site.js` and the former kyivfr-live-data routes under plain Node on the EC2 server.

- `kf-site.service` runs it on 127.0.0.1:8790; nginx sends visitors to it.
- News, losses, power and threat data come from the services already on that server.
- Update: `git pull` in `/opt/kyivfrontline/site`, `node scripts/build-pages.mjs`, `systemctl restart kf-site`.
