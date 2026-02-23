#!/bin/sh

set -e

# Because database can take a bit to start up initially
sleep 2
python manage.py migrate
exec python manage.py runserver 0.0.0.0:8000
