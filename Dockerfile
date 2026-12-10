# 아르카나 사가 : 성역의 수호자 — 독립 실행 서버
#   docker build -t arcana-saga .
#   docker run -p 8000:8000 -v arcana-data:/data arcana-saga
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/data \
    PORT=8000

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# SQLite 세이브(pad.db)가 사는 곳 — 반드시 볼륨으로 빼 둔다
RUN mkdir -p /data
VOLUME ["/data"]
EXPOSE 8000

CMD ["gunicorn", "wsgi:app", "--bind", "0.0.0.0:8000", "--workers", "1", "--threads", "8", "--timeout", "30"]
