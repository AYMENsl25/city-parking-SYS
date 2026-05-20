import requests

url = "http://localhost:8000/api/auth/register"
data = {
    "full_name": "test3",
    "email": "test3@example.com",
    "phone_number": "123456",
    "password": "test"
}

try:
    res = requests.post(url, json=data)
    print("Status:", res.status_code)
    print("Text:", res.text)
except Exception as e:
    print("Exception:", e)
