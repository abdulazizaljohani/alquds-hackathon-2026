#!/usr/bin/env python3
"""Offline publication preflight. Never print matches, filenames or source data."""
import argparse
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
PAGES = {'index.html'} | {'apps/team-%d/index.html' % i for i in range(1, 13)}
DIGITS = str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')
PHONE = re.compile(r'(?<!\d)(?:\+?(?:00)?966[\s().-]*0?|0)[\s().-]*5(?:[ .()-]*\d){8}(?!\d)')
CREDENTIAL = re.compile(
    r'''(?ix)(?:^|[^\w])(?:[a-z0-9_]*(?:pin|pass(?:word|code)?|secret|access_?token|api_?key|auth_?token|token)|رمز\s*الدخول|كلمة\s*المرور)['"]?\s*[:=]\s*(?:["'\x60][^"'\x60\r\n]+["'\x60]|\d{3,})'''
    r'|(?:gh[pousr]_|github_pat_|sk-)[a-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
)


class CheckError(Exception):
    pass


def require(ok, message):
    if not ok:
        raise CheckError(message)


def external_source(path):
    """Support exactly the original document format, from outside the checkout."""
    path = path.resolve(strict=True)
    require(ROOT not in path.parents and path.is_file(), 'Keep the source outside this repository.')
    raw = path.read_text(encoding='utf-8-sig')
    names = re.findall(r'(?m)^[ \t]*\d+\.[ \t]+([^`\r\n]+?)[ \t]+—[ \t]+`[^`\r\n]+`[ \t]*$', raw)
    error = 'Source format or counts did not match. Check the private original locally.'
    require(len(names) == len(set(names)) == 59, error)
    require(all(re.search('[ء-ي]', n) and len(n.split()) >= 2 for n in names), error)
    phones = []
    pins = []
    for line in raw.translate(DIGITS).splitlines():
        if 'واتساب المعلم' in line:
            phones.extend(re.findall(r'`(\d+)`', line))
        if re.search(r'\(PIN\)', line, re.I):
            pins.extend(re.findall(r'`(\d+)`', line))
    require(len(phones) == 2 and len(pins) == 1 and len(pins[0]) == 4, error)
    international, local = sorted(phones, key=len, reverse=True)
    require(re.fullmatch(r'05\d{8}', local) and international == '966' + local[1:], error)
    return [compact(n) for n in names], phones, pins[0]


def compact(value):
    # Collapse whitespace, Arabic marks and invisible formatting differences.
    return ''.join(c for c in unicodedata.normalize('NFKD', value) if c.isalnum())


def inspect_text(text, forbidden=None):
    # Check literal values and common textual encodings. No network access.
    decoded = re.sub(r'\\u([A-Fa-f0-9]{4})', lambda m: chr(int(m[1], 16)), unescape(unquote(text)))
    for value in (text, decoded) if text != decoded else (text,):
        digits = value.translate(DIGITS)
        require(not PHONE.search(digits) and not CREDENTIAL.search(digits), 'Possible phone or credential detected.')
        if forbidden:
            names, phones, pin = forbidden
            normalized = compact(value)
            require(not any(n in normalized for n in names), 'Private roster data detected.')
            # Only the Eastern Arabic Hijri year with an explicit era suffix
            # is a legitimate display of the same digits in the source calendar.
            no_year = re.sub(r'(?<!\d)[٠-٩]{4}\s*هـ', '', value).translate(DIGITS)
            require(pin not in no_year and not any(p in digits for p in phones), 'Private contact or credential detected.')


PUBLIC = PAGES | {'Teacher.html', 'lab.js', 'app.js', 'projects.js', 'qr.js', 'lab.css', 'styles.css',
                  'NOTICE.txt', 'hero.svg', 'mark.svg', '.nojekyll'}



def inventory(forbidden):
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
        inspect_text(data, forbidden)
        result[path] = data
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
    require({p.relative_to(DIST).as_posix() for p in files if p.suffix.lower() == '.html' and p.name != 'Teacher.html'} == PAGES,
            'Expected an entry page and all twelve project pages.')
    for path, data in files.items():
        if path.suffix == '.html':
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
    lab = files.get(DIST / 'lab.js', '')
    require('allow-same-origin' not in lab.lower(), 'Preview must have an opaque origin.')
    require('sandbox="allow-scripts"' in lab and "setAttribute('sandbox', 'allow-scripts')" in lab
            and "connect-src 'none'" in lab and "form-action 'none'" in lab and 'frame.srcdoc' in lab,
            'Check preview sandbox and CSP on both frames.')
    require(not re.search(r'''sandbox\s*=\s*["'](?!allow-scripts["'])|setAttribute\(["']sandbox["'],\s*["'](?!allow-scripts["'])''', lab, re.I),
            'Unexpected sandbox permissions in lab.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, help='Private original Markdown file outside this checkout (local use only).')
    args = parser.parse_args()
    forbidden = external_source(args.source) if args.source else None
    files = inventory(forbidden)
    check_site(files)
    # Uses a synthetic in-memory dataset and the standalone teacher tool.
    result = subprocess.run(['node', str(ROOT / 'tests' / 'teacher.cjs')], timeout=20,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    require(result.returncode == 0, 'Synthetic grading and import checks failed.')
    print('PASS: synthetic grading, CSV, JSON, recovery and HTTP import gate.')
    print('PASS: 13 public Arabic pages, local links, JavaScript syntax, sandbox and publication checks.')
    print('PASS: private source comparison.' if forbidden else 'Private source comparison skipped. Use --source locally before committing.')


if __name__ == '__main__':
    try:
        main()
    except CheckError as error:
        print('FAIL:', error, file=sys.stderr)
        sys.exit(1)
    except Exception:
        print('FAIL: unable to read or validate an input. Check file format and Node.js availability.', file=sys.stderr)
        sys.exit(1)
