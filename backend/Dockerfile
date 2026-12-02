FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PYTHONPATH=/srv \
    RITMO_OUTPUTS_DIR=/data/outputs \
    RITMO_DATA_DIR=/data/data \
    RITMO_MODELS_DIR=/data/models

WORKDIR /srv

# El contexto es la raíz del proyecto (el chat reutiliza pipeline/)
COPY backend/requirements.txt .
RUN pip install -r requirements.txt

COPY backend/app ./app
COPY pipeline ./pipeline

RUN useradd --create-home --uid 10001 ritmo
USER ritmo

EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/v1/health')"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
