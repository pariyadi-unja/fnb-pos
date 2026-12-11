# Gateway bersama di VPS (43.173.34.148)

Gateway 80/443 dikelola oleh **nginx milik netclean-staging**
(`/opt/netclean/deploy/nginx.active.conf` — ada backup `nginx.active.conf.bak-gateway`).
Konfigurasi gateway di-append setelah blok bawaan.

## Rute aktif
| Domain | Tujuan | HTTPS |
|---|---|---|
| staging.netclean.id | netclean-staging (Laravel) | LE bawaan nginx |
| stage-fnb1.netclean.id | fnb-pos-prod (`web:3000`, jaringan `fnb-pos-prod_default`) | LE: `live/stage-fnb1.netclean.id` |
| http://stage-fnb1.netclean.id:8080 | cadangan (Caddy FnB POS, tetap hidup) | — |

## Menambah aplikasi baru (contoh: pos.netclean.id)
1. DNS: A record subdomain → 43.173.34.148.
2. Issuance sertifikat via webroot (volume `netclean-staging_acme-webroot`):
   sudo docker run --rm -v netclean-staging_acme-webroot:/var/www/acme \
     -v netclean-staging_letsencrypt:/etc/letsencrypt certbot/certbot certonly \
     --webroot -w /var/www/acme -d <domain> --email pariyadi@unja.ac.id \
     --agree-tos --no-eff-email --non-interactive
3. Blok nginx `:80` (acme+redirect) & `:443` (proxy_pass ke container app);
   hubungkan jaringan: docker network connect <app>_default netclean-staging-web-1
4. `docker exec netclean-staging-web-1 nginx -t && nginx -s reload`

## Aplikasi saat ini di VPS
| Aplikasi | Folder | Compose project | DB |
|---|---|---|---|
| FnB POS prod | ~/fnb-pos | fnb-pos-prod | fnbpos |
| FnB POS staging | ~/apps/fnb-pos-staging | fnbpos-staging | fnbpos_staging |
| netclean-staging | /opt/netclean | netclean-staging | miliknya |

Staging POS: `compose.staging.yaml` (tanpa Caddy, web di 127.0.0.1:8081);
siap di-routing ke `staging-pos.netclean.id` begitu DNS dibuat.
Backup harian prod: `~/fnb-pos/backup.sh` (cron 02:15).
