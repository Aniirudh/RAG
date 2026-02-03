# PowerShell script to start ChromaDB server
# Run this in a separate terminal window and keep it running

Write-Host "Starting ChromaDB server..." -ForegroundColor Green
Write-Host "Keep this window open while using the application." -ForegroundColor Yellow
Write-Host ""

$chromaPath = Join-Path $PSScriptRoot "data\chroma_db"

python -m chromadb.cli.cli run --path $chromaPath --host localhost --port 8000
