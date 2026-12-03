#!/bin/bash
# Database backup script for Zhiling CMS
set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/db_backup_$TIMESTAMP.db"

mkdir -p $BACKUP_DIR

echo "📦 创建数据库备份..."

# Find the database file in the Docker volume
VOLUME_NAME="zhiling-cms-data"

# Check if the container is running
if ! docker compose ps app | grep -q "running\|healthy"; then
    echo "❌ CMS 容器未运行，请先启动服务"
    exit 1
fi

# Copy the database from the container
docker compose exec -T app cat /app/data/custom.db > "$BACKUP_FILE" 2>/dev/null

if [ -f "$BACKUP_FILE" ] && [ -s "$BACKUP_FILE" ]; then
    FILE_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo "✅ 备份成功！"
    echo "   📄 文件: $BACKUP_FILE"
    echo "   📊 大小: $FILE_SIZE"
    echo ""
    echo "💡 恢复方法："
    echo "   docker compose exec -T app sh -c 'cat > /app/data/custom.db' < $BACKUP_FILE"
    echo "   docker compose restart app"
else
    echo "❌ 备份失败"
    exit 1
fi

# Clean old backups (keep last 10)
echo ""
echo "🧹 清理旧备份（保留最近10个）..."
ls -t "$BACKUP_DIR"/db_backup_*.db 2>/dev/null | tail -n +11 | xargs -r rm --
echo "✅ 清理完成"
