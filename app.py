import os, json, sqlite3, uuid, re
from functools import wraps
from flask import Flask, g, jsonify, request, session, render_template
from werkzeug.security import generate_password_hash, check_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "portfolio.db")
UPLOADS = os.path.join(BASE, "static", "uploads")
ALLOWED = {"jpg", "jpeg", "png", "webp", "pdf"}

app = Flask(__name__)
app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY", "change-this-secret-key-before-deploying"),
    MAX_CONTENT_LENGTH=10 * 1024 * 1024,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
)

# ---------- Sample data (edit it later from the Admin page) ----------
DEFAULTS = {
    "profile": {
        "name": "Aarav Sharma", "title": "Hello, I'm a Student and Aspiring Developer.",
        "intro": "B.Tech Computer Science Student",
        "description": "I love building web apps, solving problems and learning new technologies. I turn ideas into clean, useful and good-looking software.",
        "photo": "", "resume": "", "fullname": "Aarav Rajesh Sharma", "dob": "15 August 2004",
        "address": "Andheri West, Mumbai, Maharashtra, India",
        "objective": "To work as a software developer where I can learn, grow and build products that help people.",
        "about": "I am a curious and hard-working college student who enjoys coding, design and teamwork. I like turning small ideas into working projects.",
        "interests": "Coding, Web Design, Chess, Photography, Cricket",
        "goals": "Become a full-stack developer, contribute to open source and build my own startup one day.",
        "email": "aarav.sharma@example.com", "phone": "+91 98765 43210",
        "linkedin": "https://www.linkedin.com/in/your-profile", "github": "https://github.com/your-username",
        "instagram": "https://www.instagram.com/your-profile",
    },
    "education": [
        {"school": "St. Xavier's High School", "college": "", "course": "Secondary (Class 10)", "degree": "SSC", "year": "2018 - 2020", "grade": "92%", "semester": ""},
        {"school": "City Junior College", "college": "", "course": "Science (Class 12)", "degree": "HSC", "year": "2020 - 2022", "grade": "88%", "semester": ""},
        {"school": "", "college": "Mumbai Institute of Technology", "course": "Computer Science", "degree": "B.Tech", "year": "2022 - 2026", "grade": "8.6 CGPA", "semester": "Semester 7"},
    ],
    "skills": [{"name": n, "level": v} for n, v in [("HTML", 92), ("CSS", 88), ("JavaScript", 82), ("Python", 85), ("Java", 75), ("C++", 70), ("Database Management", 78), ("Communication Skills", 90)]],
    "projects": [
        {"title": "Smart Study Planner", "description": "A web app that builds a daily study timetable and tracks progress with charts.", "tech": "HTML, CSS, JavaScript, Flask", "image": "", "github": "https://github.com/your-username/study-planner", "live": "https://example.com"},
        {"title": "Library Management System", "description": "Manage books, members and fines using Python and a SQLite database.", "tech": "Python, SQLite, Tkinter", "image": "", "github": "https://github.com/your-username/library-system", "live": ""},
        {"title": "Weather Dashboard", "description": "Shows live weather and a 5-day forecast for any city with a clean UI.", "tech": "JavaScript, REST API, CSS", "image": "", "github": "https://github.com/your-username/weather-app", "live": "https://example.com"},
    ],
    "certificates": [
        {"title": "Python for Everybody", "issuer": "Coursera", "year": "2024", "file": ""},
        {"title": "Winner - College Hackathon", "issuer": "MIT Tech Fest", "year": "2025", "file": ""},
        {"title": "Web Development Bootcamp", "issuer": "Udemy", "year": "2023", "file": ""},
    ],
}

# ---------- Database ----------
def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(_):
    d = g.pop("db", None)
    if d:
        d.close()

def init_db():
    c = sqlite3.connect(DB)
    c.executescript("""
    CREATE TABLE IF NOT EXISTS content(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, message TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS admin(id INTEGER PRIMARY KEY CHECK (id = 1), username TEXT, password TEXT);
    """)
    for k, v in DEFAULTS.items():
        c.execute("INSERT OR IGNORE INTO content(key,value) VALUES(?,?)", (k, json.dumps(v)))
    user = os.environ.get("ADMIN_USER", "admin")
    pw = os.environ.get("ADMIN_PASSWORD", "admin123")
    c.execute("INSERT OR IGNORE INTO admin(id,username,password) VALUES(1,?,?)", (user, generate_password_hash(pw)))
    c.commit(); c.close()

def need_login(f):
    @wraps(f)
    def w(*a, **k):
        if not session.get("admin"):
            return jsonify(error="Please log in first."), 401
        return f(*a, **k)
    return w

# ---------- Pages ----------
@app.route("/")
def home():
    return render_template("index.html")

@app.route("/admin")
def admin_page():
    return render_template("admin.html")

# ---------- Public API ----------
@app.route("/api/data")
def api_data():
    rows = db().execute("SELECT key,value FROM content").fetchall()
    return jsonify({r["key"]: json.loads(r["value"]) for r in rows})

@app.route("/api/contact", methods=["POST"])
def api_contact():
    d = request.get_json(silent=True) or {}
    name, email, msg = (str(d.get(x, "")).strip() for x in ("name", "email", "message"))
    if not (name and msg and re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email)):
        return jsonify(error="Please enter a valid name, email and message."), 400
    if len(name) > 100 or len(email) > 150 or len(msg) > 3000:
        return jsonify(error="Your message is too long."), 400
    db().execute("INSERT INTO messages(name,email,message) VALUES(?,?,?)", (name, email, msg))
    db().commit()
    return jsonify(ok=True)

# ---------- Admin API ----------
@app.route("/api/me")
def api_me():
    return jsonify(admin=bool(session.get("admin")))

@app.route("/api/login", methods=["POST"])
def api_login():
    d = request.get_json(silent=True) or {}
    r = db().execute("SELECT * FROM admin WHERE id=1").fetchone()
    if r and d.get("username") == r["username"] and check_password_hash(r["password"], d.get("password", "")):
        session.clear(); session["admin"] = True
        return jsonify(ok=True)
    return jsonify(error="Wrong username or password."), 401

@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify(ok=True)

@app.route("/api/admin/password", methods=["POST"])
@need_login
def api_password():
    d = request.get_json(silent=True) or {}
    r = db().execute("SELECT * FROM admin WHERE id=1").fetchone()
    new = str(d.get("new", ""))
    if not check_password_hash(r["password"], d.get("old", "")):
        return jsonify(error="Old password is wrong."), 400
    if len(new) < 6:
        return jsonify(error="New password must be at least 6 characters."), 400
    db().execute("UPDATE admin SET password=? WHERE id=1", (generate_password_hash(new),))
    db().commit()
    return jsonify(ok=True)

@app.route("/api/admin/upload", methods=["POST"])
@need_login
def api_upload():
    f = request.files.get("file")
    ext = f.filename.rsplit(".", 1)[-1].lower() if f and "." in f.filename else ""
    if ext not in ALLOWED:
        return jsonify(error="Only JPG, PNG, WEBP or PDF files are allowed."), 400
    name = uuid.uuid4().hex + "." + ext
    f.save(os.path.join(UPLOADS, name))
    return jsonify(file=name)

@app.route("/api/admin/messages")
@need_login
def api_messages():
    rows = db().execute("SELECT * FROM messages ORDER BY id DESC").fetchall()
    return jsonify([dict(r) for r in rows])

@app.route("/api/admin/messages/<int:mid>", methods=["DELETE"])
@need_login
def api_msg_delete(mid):
    db().execute("DELETE FROM messages WHERE id=?", (mid,)); db().commit()
    return jsonify(ok=True)

@app.route("/api/admin/<key>", methods=["POST"])
@need_login
def api_save(key):
    if key not in DEFAULTS:
        return jsonify(error="Unknown section."), 404
    data = request.get_json(silent=True)
    want = type(DEFAULTS[key])
    if not isinstance(data, want):
        return jsonify(error="Invalid data."), 400
    if want is list:
        data = [x for x in data if isinstance(x, dict)]
    db().execute("INSERT OR REPLACE INTO content(key,value) VALUES(?,?)", (key, json.dumps(data)))
    db().commit()
    return jsonify(ok=True)

init_db()
if __name__ == "__main__":
    app.run(debug=True)
