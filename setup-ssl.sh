#!/bin/bash

# LoanPay SSL Setup Script
# Usage: sudo ./setup-ssl.sh your-domain.com you@example.com

DOMAIN="${1:?Usage: sudo ./setup-ssl.sh your-domain.com you@example.com}"
EMAIL="${2:?Usage: sudo ./setup-ssl.sh your-domain.com you@example.com}"

echo "=========================================="
echo "LoanPay SSL Certificate Setup"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo "❌ Please run as root (use sudo)"
    exit 1
fi

# Get server IP
SERVER_IP=$(curl -s ifconfig.me)
echo "📍 Your server IP: $SERVER_IP"
echo ""

# Check DNS
echo "🔍 Checking DNS for $DOMAIN..."
DNS_IP=$(dig +short $DOMAIN | tail -n1)

if [ -z "$DNS_IP" ]; then
    echo "❌ DNS not configured!"
    echo ""
    echo "⚠️  ACTION REQUIRED:"
    echo "1. Go to your domain registrar (where you registered $DOMAIN)"
    echo "2. Add an A record:"
    echo "   - Hostname: pay"
    echo "   - Type: A"
    echo "   - Value: $SERVER_IP"
    echo "   - TTL: 3600 (or default)"
    echo ""
    echo "3. Wait 5-10 minutes for DNS propagation"
    echo "4. Run this script again"
    exit 1
elif [ "$DNS_IP" != "$SERVER_IP" ]; then
    echo "⚠️  DNS points to: $DNS_IP"
    echo "⚠️  But server IP is: $SERVER_IP"
    echo ""
    echo "Please update your DNS A record to point to $SERVER_IP"
    exit 1
else
    echo "✅ DNS is correctly configured!"
    echo ""
fi

# Check if port 80 is accessible
echo "🔍 Checking if Apache is accessible..."
HTTP_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://$DOMAIN)

if [ "$HTTP_CHECK" -ne 200 ] && [ "$HTTP_CHECK" -ne 301 ] && [ "$HTTP_CHECK" -ne 302 ]; then
    echo "⚠️  Cannot access http://$DOMAIN"
    echo "   HTTP Status: $HTTP_CHECK"
    echo ""
    echo "Please check:"
    echo "1. Apache is running: systemctl status apache2"
    echo "2. Firewall allows port 80: ufw status"
    echo "3. Site is enabled: apache2ctl -S | grep $DOMAIN"
    exit 1
else
    echo "✅ Apache is accessible!"
    echo ""
fi

# Install/Update certbot if needed
echo "🔍 Checking Certbot installation..."
if ! command -v certbot &> /dev/null; then
    echo "📦 Installing Certbot..."
    apt-get update
    apt-get install -y certbot python3-certbot-apache
fi
echo "✅ Certbot is ready!"
echo ""

# Run Certbot
echo "🔐 Setting up SSL certificate..."
echo ""
certbot --apache -d $DOMAIN --non-interactive --agree-tos --email $EMAIL

if [ $? -eq 0 ]; then
    echo ""
    echo "=========================================="
    echo "✅ SSL Certificate Installed Successfully!"
    echo "=========================================="
    echo ""
    echo "🌐 Your site is now available at:"
    echo "   https://$DOMAIN"
    echo ""
    echo "🔒 Certificate will auto-renew via cron"
    echo ""
    echo "📝 Next steps:"
    echo "1. Visit https://$DOMAIN"
    echo "2. Login with admin/password"
    echo "3. CHANGE THE ADMIN PASSWORD IMMEDIATELY"
    echo ""
else
    echo ""
    echo "❌ SSL setup failed!"
    echo ""
    echo "Check the error messages above."
    echo "Common issues:"
    echo "1. DNS not fully propagated (wait longer)"
    echo "2. Port 80/443 blocked by firewall"
    echo "3. Apache misconfiguration"
    echo ""
    echo "For help, check: /var/log/letsencrypt/letsencrypt.log"
fi
