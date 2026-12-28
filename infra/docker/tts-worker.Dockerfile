FROM python:3.12-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends espeak-ng \
 && rm -rf /var/lib/apt/lists/*
COPY workers/tts/synthesize.py /worker/synthesize.py
WORKDIR /work
ENTRYPOINT ["python", "/worker/synthesize.py"]
