#!/bin/bash

# Simple script to fix log directory permissions after deployment
# Run this AFTER your containers are running

echo "🔧 Fixing log directory permissions..."

# Ensure logs directory exists
mkdir -p logs

# Set ownership to Docker container user (1001:1001)
sudo chown -R 1001:1001 logs

# Set proper permissions
sudo chmod -R 755 logs

echo "✅ Log directory permissions fixed!"
echo "📁 Directory: $(pwd)/logs"
echo "👤 Owner: $(stat -c '%u:%g' logs 2>/dev/null || echo 'unknown')"
