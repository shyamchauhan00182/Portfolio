# 3D Personal Portfolio (Flask + SQLite + Three.js)

## 1. Install (VS Code)
1. Install Python 3.9 or newer.
2. Open this folder in VS Code, then open the Terminal.
3. (Optional) Make a virtual environment:
   - Windows: `python -m venv venv` then `venv\Scripts\activate`
   - Mac/Linux: `python3 -m venv venv` then `source venv/bin/activate`
4. Install Flask: `pip install -r requirements.txt`

## 2. Run
`python app.py` then open http://127.0.0.1:5000
(The 3D effect loads Three.js from the internet, so connect to Wi-Fi the first time.)

## 3. Edit your details
Open http://127.0.0.1:5000/admin
- Default login: **admin** / **admin123**
- Change the password in the "Account" tab right away.
- Edit Profile, Education, Skills, Projects and Certificates. Upload photo, resume (PDF), screenshots and certificates. Click **Save** after changes.
- The "Messages" tab shows messages sent from the contact form.

## 4. Before putting it online
Set your own secret key and admin login (examples for Windows PowerShell):
`$env:SECRET_KEY="long-random-text"`, `$env:ADMIN_PASSWORD="my-strong-password"` (the admin password is used only the first time the database is created; delete `portfolio.db` to reset everything).

## Folders
- `app.py` - backend (Flask, database, login, uploads)
- `templates/` - `index.html` (website), `admin.html` (dashboard)
- `static/css/style.css` - design
- `static/js/` - `scene.js` (3D), `main.js` (website), `admin.js` (dashboard)
- `static/uploads/` - uploaded files
- `portfolio.db` - created automatically
