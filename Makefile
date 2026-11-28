PY ?= python3.11

.PHONY: install seed api web test

install:
	cd backend && $(PY) -m venv .venv && .venv/bin/pip install -r requirements.txt
	cd frontend && npm install

seed:
	cd backend && .venv/bin/python seed.py

api:
	cd backend && .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8741

web:
	cd frontend && npm run dev

test:
	cd backend && .venv/bin/pytest
