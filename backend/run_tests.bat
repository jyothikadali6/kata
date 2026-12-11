@echo off
cd /d "%~dp0"
set PYTHONPATH=%~dp0
set SECRET_KEY=test-secret-key
set DATABASE_URL=sqlite+aiosqlite:///./test.db
set ALGORITHM=HS256
set ACCESS_TOKEN_EXPIRE_MINUTES=30
"%~dp0venv\Scripts\python.exe" -m pytest tests/ -v --tb=short --no-header --asyncio-mode=auto --no-cov 2>&1
