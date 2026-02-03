@echo off
REM Batch script to start ChromaDB server
REM Run this in a separate command prompt window and keep it running

echo Starting ChromaDB server...
echo Keep this window open while using the application.
echo.

cd /d "%~dp0"
python -m chromadb.cli.cli run --path .\data\chroma_db --host localhost --port 8000

pause
