#!/usr/bin/env python3
"""Publication gate. Never print matched values or the private roster."""
import argparse
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import subprocess
import sys
import unicodedata
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
PAGES = {'index.html'} | {f'apps/team-{i}/index.html' for i in range(1, 13)}
PUBLIC = PAGES | {'app.js', 'projects.js', 'directory.js', 'access.js', 'teacher.js', 'public.js',
                  'scores.js', 'state.json', 'delivery.js', 'lab.js', 'qr.js', 'v3.css', 'styles.css', 'lab.css',
                  'NOTICE.txt', 'hero.svg', 'mark.svg'}
ROLES = ['قائد المشروع ومخطط النظام', 'محلل المحتوى والفكرة', 'مهندس البرمجة بالذكاء الاصطناعي',
         'مصمم واجهة الجوال (UI/UX)', 'مختبر الجودة وموثق العرض', 'قائد المشروع ومحلل المحتوى']
DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')
PHONE = re.compile(r'(?<!\d)(?:\+?(?:00)?966[\s().-]*0?|0)[\s().-]*5(?:[ .()-]*\d){8}(?!\d)')
SECRET = re.compile(
    r'''(?ix)(?:^|[^\w])(?:[a-z0-9_]*(?:pin|pass(?:word|code)?|secret|access_?token|api_?key|auth_?token|token)|رمز\s*الدخول|كلمة\s*المرور)['"]?\s*[:=]\s*(?:["'\x60][^"'\x60\r\n]+["'\x60]|\d{3,})'''
    r'|(?:gh[pousr]_|github_pat_|sk-)[a-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
)
SENSITIVE = re.compile(r'''(?i)(?:^|[,{])\s*["']?(?:code|idNumber|nationalId|studentId|grades?|marks|scores|audit|sub|email|tokens?|password|pin)["']?\s*:\s*[\[{"'\d]''')
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+')
CONTACT = re.compile(r'https://wa\.me/9665\d{8}\?text=')


class CheckError(Exception):
    pass


def require(ok, message):
    if not ok:
        raise CheckError(message)


def unique(pairs):
    require(len(dict(pairs)) == len(pairs), 'Duplicate object key.')
    return dict(pairs)


def parse(s):
    return json.loads(s, object_pairs_hook=unique)


def compact(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', value) if c.isalnum())


def directory_check(source, private):
    # The public directory can only describe the 12 teams and their role slots.
    expected = "// Public groups and available roles only. No identities or individual records.\nwindow.qudsTeams=Object.freeze(Array.from({length:12},(_,i)=>Object.freeze({\n  team:i+1,section:1+Math.floor(i/6),roles:Object.freeze(i===5?[5,2,3,4]:[0,1,2,3,4])\n})));"
    require(source.strip() == expected, 'Only public team numbers, sections and roles may be published.')
    names, codes = [], []
    if private:
        private = private.resolve(strict=True)
        require(ROOT not in private.parents and private.is_file(), 'Keep the original outside the repository.')
        original = parse(private.read_text(encoding='utf-8-sig'))
        require(original['schema'] == 'alquds-roster-source-v1' and len(original['teams']) == 12, 'Unexpected source.')
        for i, team in enumerate(original['teams']):
            require(team['team'] == i+1 and team['section'] == i//6+1, 'Private source grouping mismatch.')
            order = [5, 2, 3, 4] if i == 5 else [0, 1, 2, 3, 4]
            require(len(team['members']) == len(order), 'Unexpected membership count.')
            for person, role in zip(team['members'], order):
                require(person['role']==ROLES[role], 'Unexpected role.')
                names.append(person['name'])
                codes.append(person['code'])
        require(len(names) == len(set(names)) == 59, 'Private source count mismatch.')
    return [compact(n) for n in names], codes


def public_state(s):
    state = parse(s)
    require(set(state) == {'version', 'announcement', 'teams'} and type(state['version']) is int
            and state['version'] == 3 and state['announcement'] in ('none','kickoff','paper','clinic','final','closed')
            and type(state['teams']) is list and len(state['teams']) == 12, 'Public state rejected.')
    for i, item in enumerate(state['teams']):
        require(set(item) == {'team','steps','release'} and type(item['team']) is int and item['team'] == i+1
                and type(item['steps']) is list and len(item['steps']) == 3 and all(type(s) is bool for s in item['steps'])
                and type(item['release']) is int and item['release'] in (0,1,2), 'Unsafe public team state.')


def inspect_text(data, path, names, codes):
    decoded = re.sub(r'\\u([A-Fa-f0-9]{4})', lambda m: chr(int(m[1], 16)), unescape(unquote(data)))
    for value in {data, decoded}:
        digits = value.translate(DIGITS)
        require(not CONTACT.search(digits), 'Do not expose contact links.')
        require(not PHONE.search(digits) and not SECRET.search(digits) and not EMAIL.search(digits),
                'Possible unapproved contact or secret.')
        require(not SENSITIVE.search(value) and not re.search(r'(?<!\d)[12]\d{9}(?!\d)', digits),
                'Possible individual record or identifier.')
        normalized = compact(value)
        require(not any(n in normalized for n in names), 'Name found in publication.')
        require(not any(str(code) in value for code in codes), 'Private source identifier detected.')


def inventory():
    # Inspect only exact public paths. Reject unexpected files before opening
    # any content. Never recurse into hidden VCS metadata or the parent folder.
    expected = {DIST / item for item in PUBLIC}
    directories = {DIST}
    for path in expected:
        directories.update(p for p in path.parents if DIST in p.parents)
    for folder in sorted(directories, key=lambda p: len(p.parts)):
        require(not folder.is_symlink(), 'Symbolic links are forbidden.')
        if not folder.exists():
            continue
        require(folder.is_dir(), 'Unexpected directory layout.')
        for entry in folder.iterdir():
            require(not entry.is_symlink(), 'Symbolic links are forbidden.')
            require(entry in expected or entry in directories,
                    'Unexpected file. Check publication paths and keep all private materials outside this project.')
    result = {}
    for path in sorted(expected):
        if not path.exists():
            continue
        require(path.is_file() and path.stat().st_nlink == 1, 'Unexpected file type or alias.')
        data = path.read_text(encoding='utf-8-sig')
        require(chr(0) not in data, 'Unexpected binary file.')

        result[path] = data
    require(set(result) == expected, "Incomplete publication.")
    return result


def check_link(page, raw):
    if not raw or raw.strip().startswith('#'):
        return
    url = urlsplit(raw.strip())
    if url.scheme in ('https', 'data'):
        return
    require(not url.scheme and not url.netloc, 'Unsupported link scheme.')
    name = unquote(url.path)
    require(not name.startswith('/') and '\\' not in name, 'Use relative paths compatible with project Pages.')
    if not name:
        return
    target = (page.parent / name).resolve()
    require(target == DIST or DIST in target.parents, 'Link escaped the publication folder.')
    if target.is_dir():
        target = target / 'index.html'
    require(target.is_file(), 'A local link or asset is missing.')


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.arabic = self.viewport = self.charset = self.in_title = self.title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'html':
            self.arabic = attrs.get('lang', '').split('-')[0] == 'ar' and attrs.get('dir') == 'rtl'
        if tag == 'meta':
            self.viewport |= attrs.get('name') == 'viewport' and 'width=device-width' in attrs.get('content', '')
            self.charset |= attrs.get('charset', '').lower() == 'utf-8'
        if tag == 'title':
            self.in_title = True
        require(tag != 'base', 'Base URL overrides are not allowed.')
        if tag == 'iframe':
            require(attrs.get('sandbox') == 'allow-scripts', 'Unexpected iframe sandbox permissions.')
        for attr in ('href', 'src', 'poster', 'action'):
            if attr in attrs:
                check_link(self.path, attrs[attr])

    def handle_data(self, data):
        if self.in_title and re.search('[ء-ي]', data):
            self.title = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False


def check_site(files):
    require({p.relative_to(DIST).as_posix() for p in files if p.suffix.lower() == '.html'} == PAGES,
            'Expected an entry page and all twelve project pages.')
    for path, data in files.items():
        if path.suffix == '.html':
            require('noindex, nofollow, noarchive' in data and 'quds-service' not in data, 'Unexpected public page metadata.')
            page = Page(path)
            page.feed(data)
            page.close()
            require(page.arabic and page.charset and page.viewport and page.title, 'Missing Arabic page metadata.')
        if path.suffix == '.css':
            for url in re.findall(r'''(?:url\(\s*|@import\s+)["']?([^"'\s)]+)''', data, re.I):
                check_link(path, url)
        if path.suffix == '.js':
            result = subprocess.run(['node', '--check', str(path)], stdout=subprocess.DEVNULL,
                                    stderr=subprocess.DEVNULL, timeout=20, check=False)
            require(result.returncode == 0, 'JavaScript syntax check failed.')
    entry = files[DIST / 'index.html']
    require(entry.count('<nav ') == 1 and 'data-edition="focus-4"' in entry, 'Expected one student navigation.')
    for name in ['index.html', 'app.js', 'lab.js', 'public.js', 'directory.js']:
        value = files[DIST / name]
        require(not re.search(r'QudsTeacher|QudsAccess|qudsDirectory|data-member|chatgpt\.|wa\.me|teacher\.js|access\.js|scores\.js|type="(?:password|email)"|/api/', value, re.I), 'Unexpected private link or account flow.')
    require('التسليم لم يُفتح بعد' in files[DIST / 'app.js'], 'Missing delivery status.')
    delivery = files[DIST / 'delivery.js']
    endpoint = 'https://ctffoxgbncavejqjqisj.supabase.co/functions/v1/quds-submit'
    require('src="delivery.js?' in entry and delivery.count(endpoint) == 1 and delivery.count('https://') == 1,
            'Unexpected project endpoint.')
    require(not re.search(r'localStorage|sessionStorage|indexedDB|document\.cookie|console\.|sendBeacon|chatgpt\.|wa\.me|[?&]code=|authorization|apikey|type="email"|supabase_key', delivery, re.I),
            'Do not persist, log or forward credentials.')
    require(all(value in delivery for value in ("method:'POST'", "credentials:'omit'", "redirect:'error'", "referrerPolicy:'no-referrer'",
            "result?.ready===true", "type=\"password\"", "post('login',{code:", "headers['x-quds-session']", "crypto.randomUUID()")),
            'Check status gate, session transport and retry identity.')
    lab = files.get(DIST / 'lab.js', '')
    require('عند فتحه ستدخل برمز مشروعك فقط' in files[DIST / 'app.js'], 'Missing project access note.')
    require(all(token in lab for token in ('quds-project-v1', 'data-export-kit', 'data-import-kit', 'd.team!==team')),
            'Missing team-specific local transfer.')
    require(not re.search(r'localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket', lab),
            'The public lab may not persist or transmit project content.')
    require('allow-same-origin' not in lab.lower(), 'Preview must have an opaque origin.')
    require('sandbox="allow-scripts"' in lab and "setAttribute('sandbox', 'allow-scripts')" in lab
            and "connect-src 'none'" in lab and "form-action 'none'" in lab and 'frame.srcdoc' in lab,
            'Check preview sandbox and CSP on both frames.')
    require(not re.search(r'''sandbox\s*=\s*["'](?!allow-scripts["'])|setAttribute\(["']sandbox["'],\s*["'](?!allow-scripts["'])''', lab, re.I),
            'Unexpected sandbox permissions in lab.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--roster', type=Path, help='Compare with the private V2 JSON outside the checkout, locally only.')
    args = parser.parse_args()
    files = inventory()
    names, codes = directory_check(files[DIST / 'directory.js'], args.roster)
    for path, data in files.items():
        inspect_text(data, path, names, codes)
    public_state(files[DIST / 'state.json'])
    check_site(files)
    css = ''.join(v for k,v in files.items() if k.suffix == '.css')
    require('100dvh' in css and '100vh' in css and 'env(safe-area-inset-bottom' in css and
            'overflow-x:clip' in css and not re.search(r'overflow-x:\s*hidden', css), 'Mobile layout regression.')
    require('api.github.com' not in ''.join(files.values()), 'No client writes to GitHub.')
    result = subprocess.run(['node', str(ROOT / 'tests' / 'teacher.cjs')], timeout=30,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    require(result.returncode == 0, 'Synthetic grading, encryption and public state checks failed.')
    print('PASS: 12 public team choices and role slots only, no named directory or contact links.')
    print('PASS: private records excluded, strict state schema and synthetic grading checks.')
    print('PASS: 13 Arabic pages, project access gate, links, sandbox, mobile CSS and JavaScript.')
    if args.roster:
        print('PASS: private source excluded from publication.')


if __name__ == '__main__':
    try:
        main()
    except CheckError as error:
        print('FAIL:', error, file=sys.stderr)
        sys.exit(1)
    except Exception:
        print('FAIL: unable to validate an input. Check file format and Node.js availability.', file=sys.stderr)
        sys.exit(1)
