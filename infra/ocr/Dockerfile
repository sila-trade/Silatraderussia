# Sila's OCR service (infra/ocr/README.md): docker build -t sila-ocr infra/ocr && docker run -p 8090:8090 -e OCR_TOKEN=… sila-ocr
FROM python:3.11-slim
WORKDIR /app
# (Tesseract with its Russian and English models, Debian's packages: the second engine, and the one that reads Cyrillic)
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 tesseract-ocr tesseract-ocr-rus tesseract-ocr-eng && rm -rf /var/lib/apt/lists/*
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
# the models are fetched once, at build, so the service needs no network when it runs (Tesseract's come in its packages)
RUN python -c "from rapidocr import RapidOCR; RapidOCR()" && tesseract --list-langs | grep -qx rus
COPY server.py ./
RUN useradd -r -u 10001 ocr
USER ocr
ENV PORT=8090
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request,os; urllib.request.urlopen('http://127.0.0.1:'+os.environ.get('PORT','8090')+'/health')"
CMD ["python", "server.py"]
