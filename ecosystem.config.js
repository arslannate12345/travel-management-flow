module.exports = {
  apps: [
    {
      name: 'travel-django',
      script: 'manage.py',
      args: 'runserver 0.0.0.0:8001 --noreload',
      interpreter: 'C:/Users/SURFACE/OneDrive/Documenten/Prior Approval for Travelling/.venv/Scripts/python.exe',
      cwd: 'C:/Users/SURFACE/OneDrive/Documenten/Prior Approval for Travelling',
      env: {
        DJANGO_SETTINGS_MODULE: 'backend.settings'
      },
      autorestart: true,
      max_restarts: 1000,
      restart_delay: 3000
    },
    {
      name: 'travel-react',
      script: 'node_modules/vite/bin/vite.js',
      args: '--host 0.0.0.0 --port 8000 --strictPort',
      interpreter: 'node',
      cwd: 'C:/Users/SURFACE/OneDrive/Documenten/Prior Approval for Travelling/frontend',
      autorestart: true,
      max_restarts: 1000,
      restart_delay: 3000
    }
  ]
};
