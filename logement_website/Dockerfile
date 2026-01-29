FROM python:3.13-slim

STOPSIGNAL SIGINT
WORKDIR /app
EXPOSE 8000

COPY ./requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

COPY ./logement_website/ ./logement_website/
COPY ./api/ ./api/
COPY ./data.json ./manage.py ./start-backend.sh ./

CMD ["sh", "start-backend.sh"]
