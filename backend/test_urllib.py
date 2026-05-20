import urllib.request
import urllib.error
import json

url = "http://localhost:8000/api/auth/register"
data = json.dumps({
    "full_name": "test3",
    "email": "test4@example.com",
    "phone_number": "123456",
    "password": "test"
}).encode('utf-8')

req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')

try:
    with urllib.request.urlopen(req) as f:
        print("Success:", f.read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print(f"HTTPError: {e.code}")
    print("Response body:", e.read().decode('utf-8'))
except Exception as e:
    print("Error:", e)
