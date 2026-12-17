import urllib.request
try:
    r = urllib.request.urlopen('http://127.0.0.1:8000/media/fuel_receipts/Fuel.jpg')
    print('vite:', r.status)
except Exception as e:
    print('vite ERR:', e)
