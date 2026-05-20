import urllib.request
import urllib.error
import json
import time

url = "http://localhost:8000/api/auth/register"
data = json.dumps({
    "full_name": "test_hang",
    "email": f"test_hang_{int(time.time())}@example.com",
    "phone_number": "123456",
    "password": "test"
}).encode('utf-8')

req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')

try:
    print("Sending request...")
    with urllib.request.urlopen(req, timeout=5) as f:
        print("Success:", f.read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print(f"HTTPError: {e.code}")
    print("Response body:", e.read().decode('utf-8'))
except Exception as e:
    print("Error:", e)
