# Backend settings (edit before running)
export DJANGO_SECRET_KEY="CHANGE-THIS-to-a-long-random-string"
export DJANGO_DEBUG="False"
export DJANGO_ALLOWED_HOSTS="your-domain.com,www.your-domain.com,SERVER_IP"
export DJANGO_CSRF_TRUSTED_ORIGINS="https://your-domain.com"
export DJANGO_FRONTEND_ORIGIN="https://your-domain.com"
# Same-origin deployment (frontend built files served by nginx + API proxied to gunicorn):
export DJANGO_CORS_ALLOWED_ORIGINS="https://your-domain.com"
# Optional: use PostgreSQL instead of SQLite
# export DJANGO_DB_ENGINE="django.db.backends.postgresql"
# export DJANGO_DB_NAME="travel_db"
# export DJANGO_DB_USER="travel_user"
# export DJANGO_DB_PASSWORD="secret"
# export DJANGO_DB_HOST="127.0.0.1"
# export DJANGO_DB_PORT="5432"
