#!/usr/bin/env python3
"""Registra sessões no diário de estudos (public/diario.json). Uso do tutor.

  python3 tools/diario.py sessao sessao.json     # lista de questões (uma ou várias unidades)
  python3 tools/diario.py redacao redacao.json   # redação/microtreino corrigido por critério (ver cmd_redacao)
  python3 tools/diario.py simulado simulado.json
  python3 tools/diario.py nota "Título" "Texto" [AAAA-MM-DD]
  python3 tools/diario.py plano plano.json       # próximas sessões: {"items":[{"title":..,"kind":"estudo","why":..,"topics":["título"]}]}
  python3 tools/diario.py status "Título exato da unidade" dominado|revisando|estudando|nao_iniciado [estudo|diagnostico]
  Status: estudando=Lacuna, revisando=Em consolidação. "origin":"diagnostico" no sessao.json marca a origem.
  python3 tools/diario.py resolver <id-do-erro> [<id> ...]
  python3 tools/diario.py prova suspensa ["nota"] | prova AAAA-MM-DD   # situação/data da prova
  python3 tools/diario.py unidades [filtro]      # lista títulos exatos

sessao.json: {"date":"AAAA-MM-DD", "items":[{"topic":"MRU e MRUV","discipline":"Física","total":10,
  "correct":8,"durationSeconds":1500,"perQuestion":[{"n":1,"correct":true,"seconds":90}],
  "bank":"Lista própria","status":"revisando","errors":[{"n":3,"cause":"Interpretação","note":"...",
  "concept":"Crase antes de pronome","asked":"...","marked":"B","answer":"D","reasoning":"...","tip":"..."}]}],
  "note":{"title":"...","text":"..."}}
(um único item pode vir direto no objeto, sem "items")
O relatório "Copiar para o tutor" de tools/lista-modelo.html já sai neste formato; o tutor só
acrescenta status, errors e note. marked/answer/seconds dos erros vêm do perQuestion se omitidos.
"""
import json, re, sys, unicodedata, random, string, datetime
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIARY = ROOT / 'public' / 'diario.json'
TOPICS = ROOT / 'src' / 'data' / 'topics.ts'
CAUSES = ['Erro conceitual', 'Erro de cálculo', 'Interpretação', 'Fórmula esquecida', 'Distração']
STATUSES = ['nao_iniciado', 'estudando', 'revisando', 'dominado']
KINDS = ['diagnostico', 'estudo', 'revisao', 'redacao', 'simulado', 'prova-fcc']
BRT = timezone(timedelta(hours=-3))

def slug(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def norm(s):
    s = unicodedata.normalize('NFD', s)
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if not unicodedata.combining(c)).lower()).strip()

def load_topics():
    out = []
    for line in TOPICS.read_text(encoding='utf-8').splitlines():
        m = re.match(r'\.\.\.makeUnits\((.*)\),$', line.strip())
        if not m: continue
        d, g, part, n, item, units = json.loads('[' + m.group(1) + ']')
        for t, _ in units:
            out.append({'id': slug(f'{d} {g} {item} {t}'), 'discipline': d, 'group': g, 'item': item, 'title': t})
    return out

TOP = load_topics()

def find_topic(title, discipline=None):
    hits = [t for t in TOP if norm(t['title']) == norm(title) and (not discipline or norm(t['discipline']) == norm(discipline))]
    if len(hits) != 1:
        close = [t['title'] for t in TOP if norm(title)[:8] in norm(t['title'])][:5]
        sys.exit(f'Unidade não encontrada (ou ambígua): {title!r}. Parecidas: {close}')
    return hits[0]

def uid(prefix):
    return prefix + '-' + datetime.now(BRT).strftime('%Y%m%d%H%M%S') + '-' + ''.join(random.choices(string.ascii_lowercase + string.digits, k=4))

def now_iso():
    return datetime.now(BRT).isoformat(timespec='seconds')

def load():
    d = json.loads(DIARY.read_text(encoding='utf-8')) if DIARY.exists() else {}
    d.setdefault('plan', None)
    for k in ['progress', 'sessions', 'questionSessions', 'errors', 'simulations', 'discursives', 'tutorNotes', 'statusLog']:
        d.setdefault(k, [])
    d.setdefault('version', 1)
    return d

def save(d):
    d['updatedAt'] = now_iso()
    DIARY.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

def set_status(d, topic_id, status, when, origin='estudo'):
    if status not in STATUSES: sys.exit(f'Status inválido: {status}')
    if origin not in ('estudo', 'diagnostico'): sys.exit(f'Origem inválida: {origin}')
    d['progress'] = [p for p in d['progress'] if p['topicId'] != topic_id] + [{'topicId': topic_id, 'status': status, 'updatedAt': when, 'origin': origin}]
    d['statusLog'].append({'topicId': topic_id, 'status': status, 'date': when, 'origin': origin})

def add_note(d, title, text, date, topic_ids=None):
    d['tutorNotes'].append({'id': uid('nota'), 'date': date, 'title': title, 'text': text, **({'topicIds': topic_ids} if topic_ids else {})})

def cmd_sessao(path):
    src = json.loads(Path(path).read_text(encoding='utf-8'))
    date = src.get('date') or datetime.now(BRT).strftime('%Y-%m-%d')
    items = src.get('items') or [src]
    d, when, ids = load(), now_iso(), []
    for it in items:
        t = find_topic(it['topic'], it.get('discipline'))
        total, correct = int(it['total']), int(it['correct'])
        if not (0 < total and 0 <= correct <= total): sys.exit(f'Números inválidos em {t["title"]}')
        dur = int(it.get('durationSeconds') or 0)
        pq = it.get('perQuestion') or []
        qid = uid('q')
        d['questionSessions'].append({'id': qid, 'topicId': t['id'], 'discipline': t['discipline'], 'topicTitle': t['title'],
            'bank': it.get('bank') or 'Lista própria', 'year': int(date[:4]), 'total': total, 'correct': correct,
            'wrong': total - correct, 'accuracy': round(correct / total * 100), 'date': date, 'createdAt': when,
            'source': 'tutor', 'origin': it.get('origin') or src.get('origin') or 'estudo', 'durationSeconds': dur, 'secondsPerQuestion': [int(q.get('seconds') or 0) for q in pq],
            **({'perQuestion': [{k: v for k, v in {'n': int(q.get('n') or i + 1), 'correct': bool(q.get('correct')), 'seconds': int(q.get('seconds') or 0),
                'marked': q.get('marked'), 'answer': q.get('answer'), 'guess': bool(q.get('guess')) or None}.items() if v is not None} for i, q in enumerate(pq)]} if pq else {})})
        by_n = {int(q.get('n') or i + 1): q for i, q in enumerate(pq)}
        if dur:
            d['sessions'].append({'id': uid('s'), 'topicId': t['id'], 'topicTitle': t['title'], 'discipline': t['discipline'],
                'group': t['group'], 'type': 'Questões', 'durationSeconds': dur, 'date': date, 'createdAt': when})
        for e in it.get('errors') or []:
            cause = e.get('cause') or 'Erro conceitual'
            if cause not in CAUSES: sys.exit(f'Causa inválida: {cause}. Use: {CAUSES}')
            pqn = by_n.get(int(e.get('n') or 0), {})
            rec = {'id': uid('e'), 'topicId': t['id'], 'title': t['title'], 'reason': cause,
                'note': (f"Q{e.get('n')}: " if e.get('n') else '') + e.get('note', ''), 'date': date, 'resolved': False, 'questionSessionId': qid}
            # caderno de erros: o que pedia, o que marcou, a correta, o raciocínio certo e a dica
            for k in ['concept', 'asked', 'reasoning', 'tip']:
                if e.get(k): rec[k] = e[k]
            for k in ['marked', 'answer', 'seconds']:
                v = e.get(k) if e.get(k) is not None else pqn.get(k)
                if v is not None: rec[k] = v
            if e.get('n'): rec['n'] = int(e['n'])
            d['errors'].append(rec)
        if it.get('status'): set_status(d, t['id'], it['status'], when, it.get('origin') or src.get('origin') or 'estudo')
        ids.append(t['id'])
        print(f'+ {t["title"]}: {correct}/{total}' + (f' • status {it["status"]}' if it.get('status') else '') + f' • {len(it.get("errors") or [])} erro(s)')
    if src.get('note'): add_note(d, src['note']['title'], src['note']['text'], date, ids)
    save(d)

CRITERIA = {'recorte': 2, 'interpretacao': 2, 'progressao': 3, 'vocabulario': 0.8, 'coesao': 1.6, 'morfossintaxe': 0.6}

def cmd_redacao(path):
    """Redação ou microtreino. criteria: notas por subitem do item 10.4 (máximos em CRITERIA); a nota é a soma
    se "score" não vier. problems: [{"criterion","concept","excerpt","fix"}] (concept agrupa os que se repetem).
    kind: redacao|microtreino (piece = o que foi treinado); mode: digitada|manuscrita; minutes; plan."""
    r = json.loads(Path(path).read_text(encoding='utf-8')); d = load()
    r.setdefault('date', datetime.now(BRT).strftime('%Y-%m-%d'))
    kind, mode = r.get('kind', 'redacao'), r.get('mode', 'digitada')
    if kind not in ('redacao', 'microtreino'): sys.exit('kind: redacao|microtreino')
    if mode not in ('digitada', 'manuscrita'): sys.exit('mode: digitada|manuscrita')
    crit = r.get('criteria') or {}
    for k, v in crit.items():
        if k not in CRITERIA: sys.exit(f'Critério inválido: {k}. Use: {list(CRITERIA)}')
        if not (0 <= float(v) <= CRITERIA[k]): sys.exit(f'{k} vai de 0 a {CRITERIA[k]}')
    for p in r.get('problems') or []:
        if p.get('criterion') not in CRITERIA or not p.get('concept'): sys.exit(f'Problema sem criterion/concept válidos: {p}')
    score = r.get('score')
    if score is None and kind == 'redacao' and len(crit) == len(CRITERIA): score = round(sum(float(v) for v in crit.values()), 2)
    rec = {'id': uid('red'), 'date': r['date'], 'createdAt': now_iso(), 'theme': r['theme'], 'prompt': r.get('prompt', ''),
        'answer': r.get('answer', ''), 'lines': int(r.get('lines') or 0), 'score': score, 'maxScore': 10,
        'notes': r.get('notes', ''), 'feedback': r.get('feedback', ''), 'kind': kind, 'mode': mode}
    for k in ['minutes', 'plan', 'piece', 'problems']:
        if r.get(k): rec[k] = r[k]
    if crit: rec['criteria'] = {k: float(v) for k, v in crit.items()}
    d['discursives'].append(rec)
    save(d); print('+', kind, r['theme'], score)

def cmd_simulado(path):
    r = json.loads(Path(path).read_text(encoding='utf-8')); d = load()
    bt, bc, et, ec = (int(r.get(k) or 0) for k in ['basicTotal', 'basicCorrect', 'specificTotal', 'specificCorrect'])
    total, correct = bt + et, bc + ec
    d['simulations'].append({'id': uid('sim'), 'date': r.get('date') or datetime.now(BRT).strftime('%Y-%m-%d'), 'name': r.get('name', 'Simulado'),
        'total': total, 'correct': correct, 'percent': round(correct / total * 100) if total else 0,
        'basicTotal': bt, 'basicCorrect': bc, 'specificTotal': et, 'specificCorrect': ec})
    save(d); print('+ simulado', correct, '/', total)

def main():
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    c = a[0]
    if c == 'sessao': cmd_sessao(a[1])
    elif c == 'redacao': cmd_redacao(a[1])
    elif c == 'simulado': cmd_simulado(a[1])
    elif c == 'plano':
        src = json.loads(Path(a[1]).read_text(encoding='utf-8')); d = load(); items = []
        for it in src['items']:
            if it.get('kind') not in KINDS: sys.exit(f"Tipo inválido: {it.get('kind')}. Use: {KINDS}")
            ids = [find_topic(x)['id'] for x in it.get('topics', [])]
            items.append({'title': it['title'], 'kind': it['kind'], 'why': it['why'], **({'topicIds': ids} if ids else {})})
        d['plan'] = {'updatedAt': now_iso(), 'items': items}; save(d); print(f'+ plano com {len(items)} item(ns)')
    elif c == 'nota':
        d = load(); add_note(d, a[1], a[2], a[3] if len(a) > 3 else datetime.now(BRT).strftime('%Y-%m-%d')); save(d); print('+ nota')
    elif c == 'status':
        d = load(); t = find_topic(a[1]); set_status(d, t['id'], a[2], now_iso(), a[3] if len(a) > 3 else 'estudo'); save(d); print('+ status', t['title'], a[2])
    elif c == 'resolver':
        d = load(); n = 0
        for e in d['errors']:
            if e['id'] in a[1:]: e['resolved'] = True; e['resolvedAt'] = now_iso()[:10]; n += 1
        save(d); print(f'{n} erro(s) resolvido(s)')
    elif c == 'prova':
        d = load()
        if len(a) > 1 and a[1] == 'suspensa':
            d['exam'] = {'status': 'suspenso', 'date': None, 'note': a[2] if len(a) > 2 else 'Edital suspenso'}
        else:
            datetime.date.fromisoformat(a[1])
            d['exam'] = {'status': 'marcada', 'date': a[1], 'note': a[2] if len(a) > 2 else ''}
        save(d); print('prova:', d['exam'])
    elif c == 'unidades':
        f = norm(a[1]) if len(a) > 1 else ''
        for t in TOP:
            if f in norm(t['title'] + ' ' + t['discipline'] + ' ' + t['group']): print(f"{t['discipline']} | {t['group']} | {t['title']}")
    else: sys.exit(__doc__)

if __name__ == '__main__':
    main()
