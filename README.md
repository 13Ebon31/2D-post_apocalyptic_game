# Pocket Survivor (Phaser 3)

Мобильная выживалка на Phaser 3 с UI-инвентарём под тапы (без drag&drop).

## Локальные бэкапы

Скрипт сохранит zip-архив в `backups/` с датой.

1) PowerShell (Windows):

```powershell
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
New-Item -ItemType Directory -Force -Path backups | Out-Null
Compress-Archive -Path * -DestinationPath ("backups/backup-$timestamp.zip") -Force -CompressionLevel Optimal -Exclude @('backups/*')
```

2) Node.js (кросс-платформенно): см. `tools/backup.js` и запустите:

```bash
node tools/backup.js
```

## Публикация на GitHub в пустой репозиторий

```bash
git init
git add .
git commit -m "Initial import"
git branch -M main
git remote add origin https://github.com/13Ebon31/2D-post_apocalyptic_game.git
git push -u origin main
```


