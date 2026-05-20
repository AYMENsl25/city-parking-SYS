import urllib.request
import urllib.error

url = "http://localhost:8000/"

try:
    print("Sending request to root...")
    with urllib.request.urlopen(url, timeout=3) as f:
        print("Success:", f.read().decode('utf-8'))
except Exception as e:
    print("Error:", e)
