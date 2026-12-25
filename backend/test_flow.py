import urllib.request
import json

BASE_URL = "http://127.0.0.1:8000/api/v1"

def request(method, path, data=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))

# 1. Register a test user (ignores if already registered)
print("1. Registering demo user...")
request("POST", "/auth/register", {
    "name": "Arihant Demo",
    "email": "demo@onepost.in",
    "password": "password123"
})

# 2. Login to get JWT token
print("2. Logging in...")
status, login_res = request("POST", "/auth/login", {
    "email": "demo@onepost.in",
    "password": "password123"
})
token = login_res["access_token"]
print(f"   -> Authenticated! Token: {token[:20]}...\n")

# 3. Create a multi-platform post
print("3. Creating multi-platform post...")
status, post_res = request("POST", "/posts/", {
    "title": "OnePost Launch Video",
    "targets": [
        {"platform": "instagram", "caption": "Check out our new Reel! #onepost #tech"},
        {"platform": "twitter", "caption": "One upload. Every platform. Launching OnePost!"},
        {"platform": "youtube", "caption": "OnePost Full Demo & Walkthrough"},
        {"platform": "facebook", "caption": "Excited to share our latest project update with everyone!"}
    ]
}, token=token)
post_id = post_res["id"]
print(f"   -> Created Post ID: {post_id} (Status: {post_res['status']})\n")

# 4. Publish the post now
print("4. Publishing to all platforms...")
status, pub_res = request("POST", f"/posts/{post_id}/publish", token=token)
print(f"   -> Overall Post Status: {pub_res['status'].upper()}\n")
print("   -> Platform Breakdown:")
for target in pub_res["targets"]:
    print(f"      - {target['platform'].upper():10} | Status: {target['status']:10} | ID: {target['platform_post_id'] or target['error_message']}")
