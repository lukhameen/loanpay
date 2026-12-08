# LoanPay Tracker - Quick Start Guide

## 🎉 Installation Complete!

Your LoanPay Tracker application has been successfully installed.

---

## 📍 Current Status

✅ Application installed at: `/var/www/loanpay`
✅ Database created with default data
✅ Apache configured for: `your-domain.com`
⏳ SSL certificate: Waiting for DNS setup

---

## 🚀 Quick Start (3 Steps)

### Step 1: Set Up DNS (REQUIRED)

Before you can use the domain `your-domain.com`, you need to configure DNS:

1. Log in to your domain registrar (where you registered your domain)
2. Go to DNS settings
3. Add an **A Record**:
   ```
   Type: A
   Name: pay
   Value: [YOUR_SERVER_IP]
   TTL: 3600
   ```
4. Save and wait 5-60 minutes for DNS propagation

**Check your server IP:**
```bash
curl ifconfig.me
```

**Verify DNS is working:**
```bash
dig your-domain.com
```

### Step 2: Install SSL Certificate

After DNS is set up, run the SSL setup script:

```bash
sudo /var/www/loanpay/setup-ssl.sh
```

This will automatically:
- Check if DNS is configured correctly
- Install SSL certificate via Let's Encrypt
- Configure Apache for HTTPS
- Set up auto-renewal

### Step 3: Access the Application

Once SSL is set up, visit:

🌐 **https://your-domain.com**

**Default Admin Login:**
- Username: `admin`
- Password: `password`

⚠️ **IMPORTANT**: Change this password immediately after first login!

---

## 🎯 For Testing (Without Domain)

If you want to test locally first, you can access via:

**Local Access:**
```
http://localhost
```
or
```
http://[YOUR_SERVER_IP]
```

---

## 📋 Your Friend's Loan Example

To track your friend's loan of **TZS 7,200,000**:

### 1. Create User Account (Admin)
1. Login as admin
2. Go to "Manage Users" → Click "Add New User"
3. Fill in details:
   - **Username**: (e.g., `john_doe`)
   - **Password**: (create a password for your friend)
   - **Full Name**: Your friend's name
   - **Phone**: Optional
   - **Email**: Optional
   - **Address**: Optional
4. Click "Create User"

### 2. Create Loan (Admin)
1. Go to "Manage Loans" → Click "Add New Loan"
2. Select your friend from the dropdown
3. Enter amount: `7200000` (for TZS 7,200,000)
4. Click "Create Loan"

### 3. Your Friend Makes Payments (User)
Your friend can now:
1. Login with their username and password
2. See their loan of TZS 7,200,000
3. Click "Make Payment"
4. Enter payment amount (e.g., 500000 for TZS 500,000)
5. Add optional notes
6. Submit for approval

### 4. You Approve Payments (Admin)
1. Login as admin
2. Go to "Pending Payments"
3. Review the payment
4. Click "Approve"
5. The loan balance automatically updates!

The system will show motivational quotes to encourage your friend to keep paying! 💪

---

## 🎨 Features Overview

### Admin Dashboard
- ✅ View all borrowers and loans
- ✅ Approve/reject payments
- ✅ Add/edit loan amounts
- ✅ Manage users (add phone, email, address)
- ✅ Toggle motivational quotes on/off
- ✅ Add custom motivational quotes
- ✅ Professional dark purple neon UI

### User Dashboard
- ✅ View loan balance and payment progress
- ✅ Submit payments with notes
- ✅ Track payment history
- ✅ Receive motivational quotes (if enabled)
- ✅ Update profile information
- ✅ Change password

---

## 🔒 Security Checklist

- [ ] Change admin password from `password`
- [ ] Set up SSL certificate (HTTPS)
- [ ] Use strong passwords for all users
- [ ] Regular database backups
- [ ] Keep system updated

---

## 📂 Important Files

- **Frontend**: `/var/www/loanpay/frontend/`
- **Backend**: `/var/www/loanpay/backend/`
- **Database Config**: `/var/www/loanpay/backend/config.php`
- **Apache Config**: `/etc/apache2/sites-available/loanpay.conf`
- **Logs**: `/var/log/apache2/loanpay_error.log`

---

## 🆘 Need Help?

### Database Backup
```bash
mysqldump -u root loanpay_db > backup.sql
```

### Restart Apache
```bash
sudo systemctl restart apache2
```

### View Logs
```bash
tail -f /var/log/apache2/loanpay_error.log
```

### Check Apache Status
```bash
systemctl status apache2
```

---

## 🎉 You're All Set!

Your professional loan tracking application is ready to use!

**Next Step**: Set up DNS and run the SSL setup script, then start tracking loans!

---

**Made with ❤️ | Dark Purple Neon Theme | Professional & Secure**
