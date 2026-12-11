@echo off
cd /d "%~dp0"
set PYTHONPATH=%~dp0
set SECRET_KEY=test-secret-key
set DATABASE_URL=sqlite+aiosqlite:///./test_cov.db
set ALGORITHM=HS256
set ACCESS_TOKEN_EXPIRE_MINUTES=30
"%~dp0venv\Scripts\python.exe" -m pytest tests/ -v --tb=short --asyncio-mode=auto ^
  --cov=app --cov-report=term-missing --cov-report=html:htmlcov --cov-report=xml:coverage.xml 2>&1
