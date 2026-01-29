## About docker compose
If changes are made, chances are you'll need to run `docker compose build` prior to running `docker compose up -d`.

You can also run `docker compose up -d --build`.

## Database management
Because you can't commit docker volumes... we'll have to use django's dumpdata and loaddata methods.

### To "commit" the database
In a posix shell (like git bash):
- Execute `docker compose up -d` if the containers aren't already running.
- Execute `docker exec -t <folder_name>-backend-1 python manage.py dumpdata --natural-foreign --natural-primary -e contenttypes >logement_website/data.json`
- logement_website/data.json is now a dump that can restore the db.

### To "load" the database from data.json
In a posix shell (like git bash):
- Make sure the containers are not running (`docker compose down`)
- Remove the docker volume containing postgres data: `docker volume rm <folder_name>_db-data` (you can auto complete the volume name with tab)
- Execute `docker compose up -d`
- Check the logs of the backend to make sure it waited for postgres to initialize (if it didn't, run `docker compose down` and `docker compose up -d` again)
- Run `docker exec -t <folder_name>-backend-1 python manage.py loaddata data.json` (if it errors... will have to check things)

### Note
`logement_website/data.json.bak` is the dump from the sqlite db in case we need to rollback to that one...
