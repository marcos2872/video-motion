FROM python:3.12-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir build123d==0.15.0
COPY workers/cad-build123d/build_model.py /worker/build_model.py
WORKDIR /work
ENTRYPOINT ["python", "/worker/build_model.py"]
