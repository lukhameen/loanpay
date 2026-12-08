<div align="center">

# 💸 LoanPay Tracker

**Free, open-source loan & repayment tracking for small lenders**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![PHP](https://img.shields.io/badge/PHP-7.4%2B-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-5.7%2B-4479A1?logo=mysql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)

</div>

---

Track loans, borrowers and repayments in one place. Borrowers log in to see their balance and submit payments; the admin approves them.
Includes **Quick Loans** for walk-in borrowers without an account. Plain PHP API + vanilla JS frontend, dark purple neon theme, no build step.

## Features

### Admin Features
- 📊 **Dashboard**: Overview of all loans, payments, and borrowers
- ⏳ **Payment Approval**: Approve or reject pending payments
- 💰 **Loan Management**: Create, edit, and delete loans
- 👥 **User Management**: Add borrowers with optional details (name, phone, email, address)
- 📝 **Motivational Quotes**: Add and manage motivational quotes
- ⚙️ **Settings**: Toggle motivational quotes on/off

### User Features
- 💰 **Loan Overview**: View all active loans and payment progress
- 📝 **Make Payments**: Submit payments for approval
- 📊 **Payment History**: Track all submitted payments
- 💬 **Motivational Quotes**: Receive encouragement after payments (when enabled)
- 👤 **Profile Management**: Update personal information and change password

## Installation

### 1. Database Setup
The database has already been created. Default credentials:

**Admin Login:**
- Username: `admin`
- Password: `password` (⚠️ **CHANGE THIS IMMEDIATELY!**)

### 2. Database Configuration
Copy `backend/db.local.example.php` to `backend/db.local.php` and set your database credentials there (this file is git-ignored):

```php
define('DB_HOST', 'localhost');
define('DB_USER', 'your_db_user');
define('DB_PASS', 'your_db_password');
define('DB_NAME', 'loanpay_db');
```

### 3. Apache Configuration
Create an Apache virtual host pointing to `frontend/` for your domain.

Configuration file: `/etc/apache2/sites-available/loanpay.conf` (use your own domain)

### 4. SSL Certificate Setup

⚠️ **IMPORTANT**: Before running Certbot, you need to:

1. **Set up DNS**: Create an A record for `your-domain.com` pointing to your server's IP address
2. **Wait for DNS propagation**: This can take a few minutes to 48 hours
3. **Run Certbot**:

```bash
sudo certbot --apache -d your-domain.com
```

The certificate will auto-renew via cron job.

## Usage

### Access the Application

- **Development**: http://localhost (or your server IP)
- **Production**: https://your-domain.com (after DNS and SSL setup)

### First Steps

1. **Login as Admin**:
   - Go to the application URL
   - Login with username: `admin`, password: `password`
   - **IMMEDIATELY change the admin password** in Settings

2. **Add Your First Borrower**:
   - Click "Manage Users" → "Add New User"
   - Fill in required fields (username, password, full name)
   - Optionally add phone, email, and address

3. **Create a Loan**:
   - Click "Manage Loans" → "Add New Loan"
   - Select the borrower
   - Enter loan amount (e.g., 7200000 for TZS 7,200,000)

4. **User Makes Payment**:
   - Borrower logs in with their credentials
   - Views their loan and clicks "Make Payment"
   - Enters payment amount and optional notes
   - Submits for approval

5. **Admin Approves Payment**:
   - Admin sees pending payment in "Pending Payments"
   - Reviews and clicks "Approve"
   - Loan balance is automatically updated

### Motivational Quotes

The admin can:
- Toggle quotes on/off in Settings
- Add custom quotes
- Activate/deactivate individual quotes

When enabled, users see motivational quotes after making payments to encourage them to finish paying their loans.

## File Structure

```
/var/www/loanpay/
├── backend/
│   ├── config.php          # Database configuration
│   ├── auth.php           # Authentication endpoints
│   ├── loans.php          # Loan management endpoints
│   ├── payments.php       # Payment management endpoints
│   ├── users.php          # User management endpoints
│   └── settings.php       # Settings and quotes endpoints
├── frontend/
│   ├── index.html         # Login page
│   ├── admin.html         # Admin dashboard
│   ├── user.html          # User dashboard
│   ├── css/
│   │   └── style.css      # Dark purple neon theme
│   └── js/
│       ├── auth.js        # Authentication functions
│       ├── admin.js       # Admin functionality
│       └── user.js        # User functionality
└── database/
    └── schema.sql         # Database schema
```

## Security Notes

1. **Change Default Password**: Immediately change the admin password
2. **Use HTTPS**: Always use SSL in production
3. **Database Credentials**: Use strong database passwords
4. **File Permissions**: Already set to `www-data:www-data` with `755`
5. **Backup**: Regularly backup your database

## Database Backup

To backup your database:

```bash
mysqldump -u root loanpay_db > loanpay_backup_$(date +%Y%m%d).sql
```

To restore:

```bash
mysql -u root loanpay_db < loanpay_backup_YYYYMMDD.sql
```

## Troubleshooting

### DNS Issues
If SSL certificate fails, check:
1. DNS A record exists: `dig your-domain.com`
2. Server is accessible: `ping your-domain.com`
3. Port 80/443 are open in firewall

### Database Connection Issues
- Check MySQL is running: `systemctl status mysql`
- Verify credentials in `config.php`
- Check database exists: `mysql -u root -e "SHOW DATABASES;"`

### Apache Issues
- Check Apache is running: `systemctl status apache2`
- View error logs: `tail -f /var/log/apache2/loanpay_error.log`
- Reload config: `systemctl reload apache2`

## Security notes

- Change the default `admin` password right after your first login.
- Serve the app over **HTTPS** in production.
- Database credentials live in `db.local.php`, which is git-ignored. Never commit it.
- Forms do not yet use CSRF tokens. Contributions are welcome.

Found a security issue? Please open a private security advisory on GitHub instead of a public issue.

## Contributing

Pull requests are welcome! Ideas: SMS reminders for due payments, mobile-money integration (M-Pesa, Airtel Money), interest calculation, CSV/Excel export.

1. Fork the repo
2. Create a branch: `git checkout -b feature/my-feature`
3. Commit and open a pull request

## License

Released under the [MIT License](LICENSE). Free for personal and commercial use.

---

<div align="center">

Built by **[Lukhameen Sagar](https://github.com/lukhameen)** · **[LK Technology](https://lktech.tz)** 🇹🇿

</div>
