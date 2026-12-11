"""End-to-end email test: register, login, book every event via the real API."""
import json
import urllib.error
import urllib.request

BASE = "http://localhost:8000"
EMAIL = "jyothidurgakadali@gmail.com"
PASSWORD = "Test@1234"


def call(path, method="GET", body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        res = urllib.request.urlopen(req, timeout=30)
        raw = res.read().decode()
        return res.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def main():
    # 1. register (idempotent-ish: may 409 if user exists, that's fine)
    print("register:", call("/api/auth/register", "POST", {
        "email": EMAIL,
        "username": "emailtest",
        "password": PASSWORD,
    }))

    # 2. login
    code, body = call("/api/auth/login", "POST", {"email": EMAIL, "password": PASSWORD})
    print("login:", code)
    token = body.get("access_token") if isinstance(body, dict) else None
    if not token:
        raise SystemExit("no token: " + str(body))

    # 3. list events
    code, events = call("/api/events", token=token)
    print("events:", code)
    for e in events:
        print("EVENT:", e["id"], e["name"], "seats:", e["seats_available"])

    # 4. book one ticket on every event
    for e in events:
        code, body = call(f"/api/events/{e['id']}/book", "POST", {"tickets": 1}, token=token)
        print("book", e["name"], "->", code, str(body)[:120])


if __name__ == "__main__":
    main()
