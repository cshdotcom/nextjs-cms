#!/bin/bash
# Deployment script for Zhiling CMS
set -e

echo "========================================"
echo "  智领科技 CMS 部署脚本"
echo "========================================"
echo ""

# Check if docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装 Docker"
    echo "   https://docs.docker.com/get-docker/"
    exit 1
fi

if ! command -v docker compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装 Docker Compose"
    echo "   https://docs.docker.com/compose/install/"
    exit 1
fi

# Set default environment
export NEXTAUTH_SECRET=${NEXTAUTH_SECRET:-$(openssl rand -base64 32 2>/dev/null || echo "default-secret-change-me")}
export NEXTAUTH_URL=${NEXTAUTH_URL:-http://localhost}
export COMPOSE_PROJECT_NAME=${COMPOSE_PROJECT_NAME:-zhiling-cms}

echo "📦 构建镜像..."
docker compose build --no-cache

echo ""
echo "🚀 启动容器..."
docker compose down 2>/dev/null || true
docker compose up -d

echo ""
echo "⏳ 等待服务启动..."
sleep 5

# Check health
if docker compose ps | grep -q "healthy\|running"; then
    echo ""
    echo "✅ 部署成功！"
    echo ""
    echo "========================================"
    echo "  访问信息"
    echo "========================================"
    echo "  🌐 网站首页: http://localhost"
    echo "  🔐 管理后台: http://localhost/admin/login"
    echo "  📝 默认账号: admin / admin123"
    echo ""
    echo "  💡 数据持久化在 Docker 卷 'zhiling-cms-data' 中"
    echo "  📋 查看日志: docker compose logs -f"
    echo "  🛑 停止服务: docker compose down"
    echo "========================================"
    echo ""
    echo "⚠️  重要：请尽快修改默认密码！"
    echo "   登录后台 → 站点设置 → 修改密码"
else
    echo ""
    echo "⚠️  服务可能还在启动中，请稍等片刻后检查："
    echo "   docker compose ps"
    echo "   docker compose logs -f"
fi
