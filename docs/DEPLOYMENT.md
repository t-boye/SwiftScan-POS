# SwiftScan POS - Deployment Guide

Guide for deploying SwiftScan POS to production.

---

## Pre-Deployment Checklist

- [ ] Generate strong SECRET_KEY
- [ ] Configure production database (PostgreSQL recommended)
- [ ] Set DEBUG=false
- [ ] Configure CORS for production domain
- [ ] Set up SSL/HTTPS
- [ ] Configure backup strategy
- [ ] Set up monitoring/logging

---

## Traditional Server Deployment

### Requirements
- Ubuntu 20.04+ or similar Linux
- Python 3.8+
- Node.js 16+
- Nginx
- PostgreSQL

### Backend Setup

1. Clone and setup:
```bash
git clone <repository-url>
cd SwiftScan-POS/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install gunicorn
cp .env.example .env
# Edit .env with production values
python init_db.py
```

2. Create systemd service `/etc/systemd/system/swiftscan.service`:
```ini
[Unit]
Description=SwiftScan POS Backend
After=network.target

[Service]
User=www-data
WorkingDirectory=/var/www/SwiftScan-POS/backend
Environment="PATH=/var/www/SwiftScan-POS/backend/venv/bin"
ExecStart=/var/www/SwiftScan-POS/backend/venv/bin/gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 127.0.0.1:8000
Restart=always

[Install]
WantedBy=multi-user.target
```

3. Enable service:
```bash
sudo systemctl enable swiftscan
sudo systemctl start swiftscan
```

### Frontend Setup

```bash
cd frontend
npm install
npm run build
sudo cp -r dist/* /var/www/swiftscan-frontend/
```

### Nginx Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        root /var/www/swiftscan-frontend;
        try_files $uri /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## Docker Deployment

```bash
docker-compose up -d --build
```

---

## PostgreSQL Setup

```bash
sudo apt install postgresql
sudo -u postgres psql -c "CREATE DATABASE swiftscan_pos;"
sudo -u postgres psql -c "CREATE USER swiftscan WITH PASSWORD 'your_password';"
sudo -u postgres psql -c "GRANT ALL ON DATABASE swiftscan_pos TO swiftscan;"
```

---

## SSL with Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## Production Environment Variables

```env
ENV=production
DEBUG=false
SECRET_KEY=<generate-strong-key>
DATABASE_URL=postgresql://user:pass@localhost:5432/swiftscan_pos
CORS_ORIGINS=https://yourdomain.com
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=<strong-password>
```

---

## Backup

```bash
# Daily PostgreSQL backup
pg_dump swiftscan_pos > backup_$(date +%Y%m%d).sql
```

---

## Security

1. Use firewall (UFW): only allow 80, 443, 22
2. Enable fail2ban
3. Keep system updated
4. Change default credentials
5. Use HTTPS only
