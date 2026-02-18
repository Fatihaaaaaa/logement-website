#!/bin/bash
set -e

echo "=== Démarrage Django ==="
cd logement_website
/venv/bin/python manage.py migrate --run-syncdb
/venv/bin/python manage.py runserver 0.0.0.0:8000 > /tmp/django.log 2>&1 &
DJANGO_PID=$!
cd ..

echo "=== Build + démarrage Vite ==="
cd frontend
npm run build
npm run preview -- --port 5173 --host > /tmp/vite.log 2>&1 &
VITE_PID=$!
cd ..

echo "=== Attente des serveurs ==="
timeout 60 sh -c 'until nc -z localhost 8000; do sleep 1; done' || { echo "Django timeout"; cat /tmp/django.log; exit 1; }
echo "✓ Django prêt"

timeout 60 sh -c 'until nc -z localhost 5173; do sleep 1; done' || { echo "Vite timeout"; cat /tmp/vite.log; exit 1; }
echo "✓ Vite prêt"

echo "=== Lancement Cypress ==="
cd frontend
npx cypress run --browser chrome

# Cleanup
kill $DJANGO_PID $VITE_PID 2>/dev/null || true