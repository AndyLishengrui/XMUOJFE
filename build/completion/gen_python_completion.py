#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate static Python stdlib completion data for xmuoj / py-exam.

Run with Python 3.11 (judge-server /opt/python3.11/bin/python3):
  /opt/python3.11/bin/python3 gen_python_completion.py > python_completion.json
"""
import builtins, importlib, inspect, json, keyword, re, sys

MODULES = [
    'math', 'random', 'bisect', 'heapq', 'collections', 'itertools', 'functools',
    'string', 're', 'json', 'sys', 'datetime', 'decimal', 'fractions', 'statistics',
    'copy', 'operator', 'time', 'queue', 'pathlib', 'os', 'os.path', 'typing',
    'textwrap', 'dataclasses', 'enum', 'array', 'base64', 'hashlib', 'secrets',
    'contextlib', 'abc', 'numbers', 'struct', 'unicodedata', 'stringprep',
]
TYPES = [str, list, dict, set, frozenset, tuple, int, float, bytes, bytearray, range]


def clean_doc(obj):
    doc = inspect.getdoc(obj) or ''
    if not doc:
        return ''
    doc = re.sub(r'\s+', ' ', doc).strip()
    if len(doc) > 190:
        doc = doc[:187].rstrip() + '...'
    return doc


def signature_of(obj, strip_first=False):
    try:
        sig = str(inspect.signature(obj))
    except (TypeError, ValueError):
        return ''
    sig = re.sub(r'\s+', ' ', sig)
    if strip_first:
        sig = re.sub(r'^\(\s*(?:self|cls)\s*(?:,\s*/\s*)?(?:,\s*)?', '(', sig)
        sig = re.sub(r'^\(\s*(?:self|cls)\s*\)$', '()', sig)
    if len(sig) > 140:
        sig = sig[:137] + '...)'
    return sig


def kind_of(obj):
    if inspect.isclass(obj):
        return 'class'
    if inspect.isroutine(obj):
        return 'function'
    if isinstance(obj, (int, float, str, bytes, bool, complex)):
        return 'constant'
    return 'variable'


def describe(name, obj, strip_first=False):
    d = {'kind': kind_of(obj)}
    sig = signature_of(obj, strip_first=strip_first)
    if sig:
        d['sig'] = sig
    doc = clean_doc(obj)
    if doc:
        d['doc'] = doc
    return d


def public_names(mod):
    out = []
    for n in dir(mod):
        if n.startswith('_'):
            continue
        out.append(n)
    return sorted(out)


def main():
    data = {
        'source': 'python %s stdlib (inspect)' % sys.version.split()[0],
        'keywords': sorted(set(keyword.kwlist) | set(getattr(keyword, 'softkwlist', []))),
        'builtins': {},
        'modules': {},
        'methods': {},
    }
    # builtins
    for n in sorted(dir(builtins)):
        if n.startswith('_'):
            continue
        if n in ('True', 'False', 'None', 'NotImplemented', 'Ellipsis'):
            continue
        obj = getattr(builtins, n)
        if inspect.ismodule(obj):
            continue
        data['builtins'][n] = describe(n, obj)
    # basic type methods
    for typ in TYPES:
        members = {}
        for n in sorted(dir(typ)):
            if n.startswith('_'):
                continue
            try:
                obj = getattr(typ, n)
            except Exception:
                continue
            if callable(obj):
                members[n] = describe(n, obj, strip_first=True)
        data['methods'][typ.__name__] = members
    # modules
    for modname in MODULES:
        try:
            mod = importlib.import_module(modname)
        except Exception:
            continue
        entries = {}
        for n in public_names(mod):
            try:
                obj = getattr(mod, n)
            except Exception:
                continue
            if inspect.ismodule(obj):
                # keep submodule names? skip module object itself except os.path handled separately
                continue
            # skip typing generics that are verbose? keep all selected modules
            entries[n] = describe(n, obj)
        data['modules'][modname] = entries
    # add class methods for a few very common classes (optional quality-of-life)
    extras = {
        'Counter': ('collections', 'Counter'),
        'deque': ('collections', 'deque'),
        'defaultdict': ('collections', 'defaultdict'),
        'datetime': ('datetime', 'datetime'),
        'timedelta': ('datetime', 'timedelta'),
    }
    for tname, (m, attr) in extras.items():
        try:
            cls = getattr(importlib.import_module(m), attr)
        except Exception:
            continue
        members = {}
        for n in sorted(dir(cls)):
            if n.startswith('_'):
                continue
            try:
                obj = getattr(cls, n)
            except Exception:
                continue
            if callable(obj):
                members[n] = describe(n, obj, strip_first=True)
        if members:
            data['methods'][tname] = members
    json.dump(data, sys.stdout, ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    main()
