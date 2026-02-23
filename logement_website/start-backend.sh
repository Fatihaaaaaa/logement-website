#!/bin/sh

set -e

python manage.py migrate || ( sleep 5 && false )
exec python manage.py runserver 0.0.0.0:8000
