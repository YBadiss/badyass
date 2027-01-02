# One user per app on the droplet

**The standard:** every new app that runs a program on the droplet, or holds secrets or data, gets its own Linux user. A hole in
one site then doesn't give away the others' keys and data. Static sites (just files served by nginx) don't need one: they stay
with `deploy`.

| User | What it does |
|---|---|
| `<app>` | Runs the app under its own PM2, and CI deploys as it. Owns `/home/<app>/secrets` and `/var/www/<app>`. No sudo |
| `vhosts` | Owns the nginx files of these apps, tests and reloads nginx. CI only, runs nothing |
| `deploy` | The static sites, and the apps from before this standard |

Apps with their own user: `ackshually`.

## Rules

- **An app's user never owns an nginx file or reloads nginx.** nginx reads its config as root, so whoever can change it can take
  over the machine. That's what `vhosts` is for.
- **One deploy key per app**, kept in its repo's GitHub `production` environment, limited to `main`. Never reuse another app's.
- **Secrets** go in `/home/<app>/secrets/<app>.env`, mode 600. Never in the deploy folder or the repo.
- **Data** goes in `/var/www/<app>/data`, outside the folders each deploy replaces.
- **Programs listen on `127.0.0.1`**, on a port of their own: 3000 recip.it, 3001 metro-boulot.photos, 3002 and 3003 ackshually
  (3013 during its deploys), 3004 glossaire-darija.
- Each app's PM2 takes about 60 MB of memory. Check there's room with `free -m` first.

## A new app

1. Make its deploy key:
   ```sh
   ssh-keygen -t ed25519 -N '' -C ci-deploy-<app>@github-actions -f <app>-deploy
   ```
2. Create its users and folders with [`add-app-user.sh`](../config/server/add-app-user.sh). It can be run again safely:
   ```sh
   ssh badyass 'cat > add-app-user.sh' < config/server/add-app-user.sh
   ssh badyass "sudo bash add-app-user.sh <app> '$(cat <app>-deploy.pub)'; rm add-app-user.sh"
   ```
3. In the app's GitHub repo, make a `production` environment that only `main` can use. Then, from a clone of it:
   ```sh
   gh secret set SSH_DEPLOY_KEY --env production < <app>-deploy
   gh variable set DEPLOY_USER --body <app>
   rm <app>-deploy <app>-deploy.pub
   ```
   `SSH_KNOWN_HOSTS` is the same as in the other repos.
4. Create the env file on the droplet:
   ```sh
   sudo -u <app> install -m 600 /dev/null /home/<app>/secrets/<app>.env
   sudo -u <app> nano /home/<app>/secrets/<app>.env
   ```
5. Copy ackshually's [deploy script](https://github.com/YBadiss/ackshually/blob/main/Server/scripts/deploy.sh) and workflows. The
   deploy job needs `environment: production`, and the nginx one connects with `DEPLOY_USER: vhosts`.
6. Add the app to the list and the ports above.

To look at it on the droplet: `sudo -iu <app> pm2 ls`, `sudo -iu <app> pm2 logs`.

## Moving an older app

Same steps, plus the switch. That's how ackshually moved, with 6 seconds of downtime:

1. Back up its data, its env file and `deploy`'s `dump.pm2` somewhere only root can read.
2. Run `add-app-user.sh`. From here CI can't update the app's nginx file until its workflow connects as `vhosts`.
3. Copy the env file to `/home/<app>/secrets/`.
4. Stop the app in `deploy`'s PM2, without deleting it: that's the way back.
5. `chown -hR <app>:<app> /var/www/<app>`, then `chmod 750` on it (755 if nginx serves files from it itself).
6. Start it as `<app>` with the same settings, check it answers, then `pm2 save`.
7. Delete it from `deploy`'s PM2 and `pm2 save` there too, or it comes back at the next reboot.
8. Point CI at the new user and deploy once. Then remove the app's old env file, its key in `deploy`'s `authorized_keys`, and the
   backup.
