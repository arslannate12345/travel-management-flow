# Deployment Guide — Prior Approval for Travelling System

This guide deploys the full system (Django REST API + React frontend) onto a **Linux server** (Ubuntu 22.04/24.04, works the same for a VPS, cloud VM, or "IVE server") using **gunicorn + nginx**. A Windows Server variant is given at the end.

> Same-origin deployment: nginx serves the built React app and proxies `/api`, `/static`, `/media` to Django. No CORS problems, one domain, HTTPS via certbot.

---

## 1. Architecture

```
Browser ──> nginx (:80/:443)
             ├── /            -> React production build (frontend/dist)
             ├── /api/        -> gunicorn 127.0.0.1:8001 (Django)
             ├── /static/     -> collectstatic output (Django admin CSS)
             └── /media/      -> uploads (QR codes, receipts, readings)
```

- **Backend:** Django 5 + DRF, token auth, SQLite (or PostgreSQL).
- **Frontend:** React + Vite; `frontend/src/api/Api.js` uses a relative `baseURL = '/api'`, so it works unchanged on any domain.
- **Deployment files** in the `deploy/` folder of this project:
  - `.env.example.sh` — environment variables template
  - `travel.service` — systemd unit for gunicorn
  - `nginx-travel.conf` — nginx site config

---

## 2. Server preparation (Ubuntu)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3-venv python3-pip nginx git
sudo adduser --system --group www-data --home /opt/travel-app travel || true
sudo mkdir -p /opt/travel-app /var/log/travel
sudo chown -R www-data:www-data /opt/travel-app /var/log/travel
```

Optionally install PostgreSQL:

```bash
sudo apt install -y postgresql libpq-dev
sudo -u postgres psql -c "CREATE DATABASE travel_db;"
sudo -u postgres psql -c "CREATE USER travel_user WITH PASSWORD 'secret';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE travel_db TO travel_user;"
# Add 'dj-database-url' or configure via DJANGO_DB_* env vars (settings.py already supports them).
```

---

## 3. Upload the code

Copy the project to `/opt/travel-app` (scp, git clone, or zip upload):

```bash
# from your machine
scp -r "Prior Approval for Travelling"/* user@SERVER_IP:/opt/travel-app/
# or
git clone <your-repo-url> /opt/travel-app
```

Do **not** copy `db.sqlite3`, `media/` from dev unless you want the data; to keep existing dev data, back up and copy both.

---

## 4. Python environment + backend build

```bash
cd /opt/travel-app
sudo -u www-data python3 -m venv venv
sudo -u www-data ./venv/bin/pip install --upgrade pip
sudo -u www-data ./venv/bin/pip install -r requirements.txt
```

`requirements.txt` now includes `gunicorn` (app server) and `whitenoise` (static fallback).

### 4.1 Environment file

```bash
sudo cp deploy/.env.example.sh /opt/travel-app/deploy/.env.sh
sudo nano /opt/travel-app/deploy/.env.sh
```

Set at minimum:

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | long random string (`python3 -c "import secrets; print(secrets.token_urlsafe(64))"`) |
| `DJANGO_DEBUG` | `False` on the server |
| `DJANGO_ALLOWED_HOSTS` | your domain, `www.`, and server IP, comma separated |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | `https://your-domain.com` (with scheme) |
| `DJANGO_FRONTEND_ORIGIN` | `https://your-domain.com` — encoded in vehicle QR codes |
| `DJANGO_CORS_ALLOWED_ORIGINS` | `https://your-domain.com` |

> **Important:** regenerate the QR codes after changing `FRONTEND_ORIGIN` (Django admin → vehicles) so phones scan to the new domain.

### 4.2 Migrate, collect static, create admin

```bash
cd /opt/travel-app
sudo -u www-data ./venv/bin/python manage.py migrate
sudo -u www-data ./venv/bin/python manage.py collectstatic --noinput
sudo -u www-data ./venv/bin/python manage.py createsuperuser
# Optional seed data:
sudo -u www-data ./venv/bin/python backend/seed.py
```

---

## 5. Frontend build

```bash
sudo apt install -y nodejs npm   # or install Node 20 LTS from nodesource
cd /opt/travel-app/frontend
sudo npm install
sudo npm run build               # outputs to frontend/dist
sudo chown -R www-data:www-data dist
```

No API-URL change is needed — the app already calls `/api` relatively.

---

## 6. gunicorn (systemd)

```bash
sudo cp /opt/travel-app/deploy/travel.service /etc/systemd/system/travel.service
sudo nano /etc/systemd/system/travel.service   # verify User= and paths
sudo systemctl daemon-reload
sudo systemctl enable --now travel
sudo systemctl status travel
curl -s http://127.0.0.1:8001/api/config/ | head   # should return JSON
```

---

## 7. nginx

```bash
sudo cp /opt/travel-app/deploy/nginx-travel.conf /etc/nginx/sites-available/travel
sudo nano /etc/nginx/sites-available/travel     # set your domain + paths
sudo ln -s /etc/nginx/sites-available/travel /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Open `http://your-domain.com` — the login page should load and sign in against the API.

---

## 8. HTTPS (strongly recommended)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

certbot rewrites nginx to 443 automatically. Then update in `.env.sh`:
`DJANGO_FRONTEND_ORIGIN=https://your-domain.com`, `DJANGO_CSRF_TRUSTED_ORIGINS=https://your-domain.com`, `DJANGO_CORS_ALLOWED_ORIGINS=https://your-domain.com`, and `sudo systemctl restart travel`.

---

## 9. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

Only ports 22/80/443 are open; gunicorn stays on localhost.

---

## 10. Logging, backups, updates

**Logs**

```bash
sudo journalctl -u travel -f          # gunicorn logs
sudo tail -f /var/log/nginx/error.log # nginx logs
```

**Daily backup (cron)** — SQLite case:

```bash
sudo crontab -e
# 2:30 every day:
30 2 * * * sqlite3 /opt/travel-app/db.sqlite3 ".backup /var/backups/travel-$(date +\%F).sqlite3"
```

Also back up `media/` (uploads) and `.env.sh`.

**Deploying an update**

```bash
cd /opt/travel-app
# git pull (or upload changed files)
sudo -u www-data ./venv/bin/pip install -r requirements.txt
sudo -u www-data ./venv/bin/python manage.py migrate
sudo -u www-data ./venv/bin/python manage.py collectstatic --noinput
cd frontend && sudo npm install && sudo npm run build
sudo systemctl restart travel
```

---

## 11. Post-deployment checklist

- [ ] `https://your-domain.com` loads login page
- [ ] Login works; dashboard data loads
- [ ] `/admin/` reachable with `DJANGO_DEBUG=False`
- [ ] Vehicle QR scan from phone opens `https://your-domain.com` scan page
- [ ] File uploads (fuel receipts, readings) save and display
- [ ] PDF/report downloads work
- [ ] Backups are being created
- [ ] Default/weak passwords changed; `DJANGO_SECRET_KEY` is unique

---

## 12. Windows Server alternative (IIS)

If the "IVE server" runs Windows:

1. Install **Python 3.12**, **Node 20**, **URL Rewrite** and **wfastcgi** (`pip install wfastcgi gunicorn` → use **waitress** instead: `pip install waitress`).
2. Run the app with waitress:
   `waitress-serve --host=127.0.0.1 --port=8001 backend.wsgi:application` (as a scheduled task or NSSM service, with the same `DJANGO_*` env vars set system-wide).
3. Build the frontend (`npm run build`) and point IIS site root to `frontend/dist` with URL Rewrite fallback rule → `index.html`.
4. Add reverse-proxy rules for `/api`, `/static`, `/media` → `http://127.0.0.1:8001` (IIS ARR proxy), with `maxAllowedContentLength` raised for uploads.

The Linux route is recommended; it matches the provided `deploy/` files.

---

## 13. Troubleshooting

| Symptom | Fix |
|---|---|
| `Bad Request (400)` | `DJANGO_ALLOWED_HOSTS` missing your host |
| Login works, API calls 403/CORS | `DJANGO_CORS_ALLOWED_ORIGINS` doesn't match the site URL scheme+domain exactly |
| 502 Bad Gateway | gunicorn not running: `sudo systemctl status travel`, check `/var/log/travel/error.log` |
| Admin has no styling | `collectstatic` not run, or nginx `location /static/` path wrong |
| Media 404 | nginx `alias /opt/travel-app/media/;` path wrong, or permissions (`chown www-data`) |
| QR opens 127.0.0.1 | `DJANGO_FRONTEND_ORIGIN` not set / QR codes not regenerated |
| Migrate fails on Postgres | check `DJANGO_DB_*` values; install `psycopg2-binary` in the venv |
