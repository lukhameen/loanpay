#!/bin/bash

echo "═══════════════════════════════════════════════"
echo "LoanPay Tracker - Installation Check"
echo "═══════════════════════════════════════════════"
echo ""

# Check database
echo "🗄️  Checking Database..."
if mysql -u root -e "USE loanpay_db; SELECT COUNT(*) FROM users;" &>/dev/null; then
    echo "✅ Database is working"
    USER_COUNT=$(mysql -u root -e "USE loanpay_db; SELECT COUNT(*) FROM users;" -N -B 2>/dev/null | tail -1)
    QUOTE_COUNT=$(mysql -u root -e "USE loanpay_db; SELECT COUNT(*) FROM motivational_quotes;" -N -B 2>/dev/null | tail -1)
    echo "   - Users: $USER_COUNT"
    echo "   - Quotes: $QUOTE_COUNT"
else
    echo "❌ Database error"
fi
echo ""

# Check Apache
echo "🌐 Checking Apache..."
if systemctl is-active --quiet apache2; then
    echo "✅ Apache is running"
else
    echo "❌ Apache is not running"
fi

if apache2ctl -S 2>&1 | grep -q "loanpay"; then
    echo "✅ Virtual host configured"
else
    echo "❌ Virtual host not found"
fi
echo ""

# Check files
echo "📁 Checking Files..."
if [ -d "/var/www/loanpay/frontend" ]; then
    echo "✅ Frontend exists"
else
    echo "❌ Frontend missing"
fi

if [ -d "/var/www/loanpay/backend" ]; then
    echo "✅ Backend exists"
else
    echo "❌ Backend missing"
fi
echo ""

# Check permissions
echo "🔐 Checking Permissions..."
OWNER=$(stat -c '%U' /var/www/loanpay/frontend)
if [ "$OWNER" = "www-data" ]; then
    echo "✅ Permissions correct"
else
    echo "⚠️  Owner is $OWNER (should be www-data)"
fi
echo ""

# Check DNS
echo "🌍 Checking DNS..."
DNS_IP=$(dig +short your-domain.com 2>/dev/null | tail -n1)
if [ -z "$DNS_IP" ]; then
    echo "⚠️  DNS not configured yet"
    echo "   Run: sudo /var/www/loanpay/setup-ssl.sh for instructions"
else
    echo "✅ DNS points to: $DNS_IP"
fi
echo ""

# Check SSL
echo "🔒 Checking SSL..."
if [ -d "/etc/letsencrypt/live/your-domain.com" ]; then
    echo "✅ SSL certificate installed"
    EXPIRY=$(openssl x509 -enddate -noout -in /etc/letsencrypt/live/your-domain.com/cert.pem 2>/dev/null | cut -d= -f2)
    echo "   Expires: $EXPIRY"
else
    echo "⚠️  SSL not installed yet"
    echo "   Run: sudo /var/www/loanpay/setup-ssl.sh"
fi
echo ""

echo "═══════════════════════════════════════════════"
echo "Installation Check Complete!"
echo "═══════════════════════════════════════════════"
