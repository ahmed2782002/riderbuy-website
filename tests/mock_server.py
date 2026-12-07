"""خادم اختبار يحاكي واجهات Supabase المستخدمة، فوق PostgreSQL حقيقي (RLS حقيقية)."""
import json, re, subprocess, sys, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit, parse_qsl, unquote
ROOT = Path(__file__).parent.parent / 'site'
PGHOST, PORT = sys.argv[1], int(sys.argv[2])
ADMIN = '00000000-0000-0000-0000-000000000001'
USERS = {'admin@test.local': ('AdminPass!1', ADMIN), 'user@test.local': ('UserPass!1', '00000000-0000-0000-0000-000000000002')}
FILES = {}

def lit(v):
    if v is None: return 'null'
    if isinstance(v, (dict, list)): v = json.dumps(v, ensure_ascii=False)
    return "'" + str(v).replace("'", "''") + "'"

def ident(s):
    assert re.fullmatch(r'[a-z_]+', s); return s

def sql(q, role, sub=''):
    full = f"set role {role}; select set_config('request.jwt.sub',{lit(sub)},false); select set_config('request.headers','{{\"x-forwarded-for\":\"10.0.0.1\"}}',false);\n\\echo ---\n{q};"
    r = subprocess.run(['psql', '-h', PGHOST, '-U', 'postgres', '-d', 'rb', '-qtA', '-v', 'ON_ERROR_STOP=1'], input=full, capture_output=True, text=True)
    if r.returncode: raise RuntimeError(r.stderr.split('ERROR:', 1)[-1].strip().split('\n')[0])
    return r.stdout.split('---\n', 1)[1].strip()

class H(SimpleHTTPRequestHandler):
    def __init__(s, *a): super().__init__(*a, directory=str(ROOT))
    def log_message(s, *a): pass
    def end_headers(s):
        csp = next(l.split(':', 1)[1].strip() for l in (ROOT/'_headers').read_text().splitlines() if 'Content-Security-Policy' in l)
        s.send_header('Content-Security-Policy', csp); super().end_headers()
    def out(s, code, data=b'', ctype='application/json'):
        if not isinstance(data, bytes): data = json.dumps(data).encode()
        s.send_response(code); s.send_header('Content-Type', ctype); s.send_header('Content-Length', str(len(data))); s.end_headers(); s.wfile.write(data)
    def do_GET(s):
        if s.path.startswith('/js/config.js'):
            return s.out(200, f"window.RB_CONFIG={{SUPABASE_URL:'http://localhost:{PORT}',SUPABASE_ANON_KEY:'anon'}};".encode(), 'text/javascript')
        if s.path.startswith(('/rest/', '/storage/')): return s.api('GET')
        return super().do_GET()
    def do_POST(s): s.api('POST')
    def do_PATCH(s): s.api('PATCH')
    def do_DELETE(s): s.api('DELETE')
    def api(s, method):
        u = urlsplit(s.path); path = unquote(u.path); q = dict(parse_qsl(u.query))
        raw = s.rfile.read(int(s.headers.get('Content-Length') or 0))
        tok = (s.headers.get('Authorization') or '')[7:]
        sub = tok[4:] if tok.startswith('tok:') else ''
        role = 'authenticated' if sub else 'anon'
        try:
            if path == '/auth/v1/token':
                b = json.loads(raw); x = USERS.get(b.get('email'))
                if not x or x[0] != b.get('password'): return s.out(400, {'error_description': 'Invalid login credentials'})
                return s.out(200, {'access_token': 'tok:' + x[1], 'refresh_token': 'r', 'expires_in': 3600})
            if path == '/auth/v1/logout': return s.out(204)
            if path.startswith('/storage/v1/object/'):
                name = path.split('/documents/', 1)[1]
                if method == 'POST':
                    ct = s.headers.get('Content-Type')
                    if len(raw) > 5242880 or ct not in ('application/pdf', 'image/jpeg', 'image/png'): return s.out(400, {'message': 'rejected by bucket limits'})
                    sql(f"insert into storage.objects(bucket_id,name) values('documents',{lit(name)})", role, sub); FILES[name] = raw
                    return s.out(200, {'Key': name})
                if method == 'GET':
                    if sql(f"select count(*) from storage.objects where name={lit(name)}", role, sub) != '1': return s.out(404, {'message': 'Object not found'})
                    return s.out(200, FILES[name], 'application/octet-stream')
                if sql(f"with d as (delete from storage.objects where name={lit(name)} returning 1) select count(*) from d", role, sub) == '1': FILES.pop(name, None)
                return s.out(200, {})
            if path.startswith('/rest/v1/rpc/'):
                fn = ident(path.rsplit('/', 1)[1]); b = json.loads(raw or b'{}')
                args = ','.join(f"{ident(k)} => {lit(v)}" for k, v in b.items())
                return s.out(200, (sql(f"select to_json(public.{fn}({args}))", role, sub) or 'null').encode())
            t = 'public.' + ident(path.rsplit('/', 1)[1])
            where = ' and '.join(f"{ident(k)}::text={lit(v[3:])}" for k, v in q.items() if v.startswith('eq.')) or 'true'
            if method == 'GET':
                order = ''
                if 'order' in q: c, d = q['order'].split('.'); order = f' order by {ident(c)} ' + ('desc' if d == 'desc' else 'asc')
                page = f" limit {int(q.get('limit', 1000))} offset {int(q.get('offset', 0))}"
                return s.out(200, sql(f"select coalesce(json_agg(x),'[]') from (select * from {t} where {where}{order}{page}) x", role, sub).encode())
            b = json.loads(raw or b'{}')
            if method == 'POST':
                sql(f"insert into {t}({','.join(map(ident, b))}) values({','.join(map(lit, b.values()))})", role, sub); return s.out(201)
            if method == 'PATCH':
                sets = ','.join(f'{ident(k)}={lit(v)}' for k, v in b.items())
                cols = '*'
                return s.out(200, sql(f"with u as (update {t} set {sets} where {where} returning {cols}) select coalesce(json_agg(u),'[]') from u", role, sub).encode())
            sql(f"delete from {t} where {where}", role, sub); return s.out(204)
        except RuntimeError as e:
            return s.out(403 if 'permission' in str(e) or 'security' in str(e) else 400, {'message': str(e)})

ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
