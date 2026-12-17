import urllib.request, json, urllib.error
req = urllib.request.Request(
    'http://127.0.0.1:8000/api/auth/login/',
    data=json.dumps({'username': 'finance', 'password': 'finance'}).encode(),
    headers={'Content-Type': 'application/json'})
try:
    d = json.loads(urllib.request.urlopen(req).read())
    print('OK, token len', len(d['token']))
except urllib.error.HTTPError as e:
    print('ERR', e.code, e.read()[:200])
