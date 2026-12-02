"""Gera as versões em inglês (/en/, /cv/en/) e espanhol (/es/, /cv/es/) a partir das páginas em português.

Uso: python _i18n/gerar.py   (rodar na raiz do repositório)
As páginas em português são a fonte. Este script também mantém nelas o seletor de idioma,
os links alternativos (hreflang) e o redirecionamento por ?lang=. A pasta começa com "_"
para o GitHub Pages não publicá-la.
"""
import html, json, os, re, sys
from html.parser import HTMLParser

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from traducoes import T, JS

SITE = 'https://andersontech.site'
IDIOMAS = {'en': 0, 'es': 1}
LOCALE = {'pt': 'pt_BR', 'en': 'en_US', 'es': 'es_ES'}
HTMLLANG = {'pt': 'pt-BR', 'en': 'en', 'es': 'es'}
ROTULO_SELETOR = {'pt': 'Idioma', 'en': 'Language', 'es': 'Idioma'}
ATRS = ('alt', 'aria-label', 'title', 'placeholder', 'content')


class Tradutor(HTMLParser):
    """Reescreve o HTML trocando só textos e atributos que estão no dicionário."""

    def __init__(self, idx):
        super().__init__(convert_charrefs=False)
        self.idx, self.saida, self.pilha, self.faltando = idx, [], [], []

    def _tag(self, raw):
        def troca(m):
            nome, aspas, valor = m.group(1), m.group(2), m.group(3)
            chave = html.unescape(valor)
            if nome.lower() in ATRS and chave in T:
                return f'{nome}={aspas}{html.escape(T[chave][self.idx], quote=True)}{aspas}'
            return m.group(0)
        return re.sub(r'([\w:-]+)=(["\'])(.*?)\2', troca, raw)

    def handle_starttag(self, tag, attrs):
        self.saida.append(self._tag(self.get_starttag_text()))
        if tag not in ('br', 'img', 'meta', 'link', 'input', 'source', 'use', 'path', 'circle', 'rect'):
            self.pilha.append(tag)

    def handle_startendtag(self, tag, attrs):
        self.saida.append(self._tag(self.get_starttag_text()))

    def handle_endtag(self, tag):
        self.saida.append(f'</{tag}>')
        if self.pilha and self.pilha[-1] == tag:
            self.pilha.pop()

    def handle_data(self, data):
        if any(t in ('script', 'style') for t in self.pilha) or not data.strip():
            self.saida.append(data)
            return
        nucleo = ' '.join(data.split())
        if nucleo in T:
            ini = data[:len(data) - len(data.lstrip())]
            fim = data[len(data.rstrip()):]
            self.saida.append(ini + html.escape(T[nucleo][self.idx], quote=False) + fim)
        else:
            if re.search('[a-zà-ú]{3}', nucleo) and re.search('[ãõçáéíóúâêô]', nucleo, re.I):
                self.faltando.append(nucleo)
            self.saida.append(data)

    def handle_entityref(self, name):
        self.saida.append(f'&{name};')

    def handle_charref(self, name):
        self.saida.append(f'&#{name};')

    def handle_comment(self, data):
        self.saida.append(f'<!--{data}-->')

    def handle_decl(self, decl):
        self.saida.append(f'<!{decl}>')


def traduz(fonte, idx):
    t = Tradutor(idx)
    t.feed(fonte)
    t.close()
    return ''.join(t.saida), t.faltando


def prefixa_relativos(s, prefixo):
    """Acrescenta um prefixo aos href/src relativos (assets, cv, PDF)."""
    def troca(m):
        attr, valor = m.group(1), m.group(2)
        if re.match(r'(https?:|mailto:|tel:|data:|#|/)', valor):
            return m.group(0)
        return f'{attr}="{prefixo}{valor}"'
    return re.sub(r'\b(href|src)="([^"]*)"', troca, s)


def cabecalho_comum(s, lang, cv):
    """Seletor no <head>: hreflang, redirecionamento por ?lang= e textos do JavaScript."""
    base = '/cv/' if cv else '/'
    alt = ''.join(f'\n  <link rel="alternate" hreflang="{HTMLLANG[l]}" href="{SITE}{base}{"" if l == "pt" else l + "/"}">' for l in ('pt', 'en', 'es'))
    alt += f'\n  <link rel="alternate" hreflang="x-default" href="{SITE}{base}">'
    redir = ('\n  <script>(function(){var m=/[?&]lang=(pt(?:-br)?|br|en|es)\\b/i.exec(location.search);if(!m)return;'
             'var l=m[1].toLowerCase();l=(l==="en"||l==="es")?l:"pt";var cv=/^\\/cv(\\/|$)/.test(location.pathname);'
             'var alvo=(cv?"/cv/":"/")+(l==="pt"?"":l+"/");if(location.pathname.replace(/index\\.html$/,"")!==alvo)location.replace(alvo+location.hash);})();</script>')
    js = '' if cv else f'\n  <script>window.TXT = {json.dumps(JS[lang], ensure_ascii=False)};</script>'
    s = re.sub(r'\n  <link rel="alternate" hreflang=[^\n]*', '', s)
    s = re.sub(r'\n  <script>\(function\(\)\{var m=/\[\?&\]lang=[^\n]*', '', s)
    s = re.sub(r'\n  <script>window\.TXT = [^\n]*', '', s)
    return s.replace('</title>', '</title>' + alt + redir + js, 1)


def seletor(lang, cv):
    base = '/cv/' if cv else '/'
    itens = ''.join(
        f'<a href="{base}{"" if l == "pt" else l + "/"}" hreflang="{HTMLLANG[l]}" lang="{HTMLLANG[l]}"{" aria-current=\"page\"" if l == lang else ""}>{l.upper()}</a>'
        for l in ('pt', 'en', 'es'))
    return f'<nav class="idiomas" aria-label="{ROTULO_SELETOR[lang]}">{itens}</nav>'


def poe_seletor(s, lang, cv):
    s = re.sub(r'<nav class="idiomas"[^>]*>.*?</nav>', '', s)
    if cv:
        return s.replace('<nav class="barra">', '<nav class="barra">' + seletor(lang, cv), 1)
    return s.replace('<div class="abertura-texto">', '<div class="abertura-texto">\n      ' + seletor(lang, cv), 1)


def main():
    raiz = os.getcwd()
    fontes = {'index.html': False, 'cv/index.html': True}
    faltas = set()
    for arq, cv in fontes.items():
        caminho = os.path.join(raiz, arq)
        pt = open(caminho, encoding='utf-8').read()
        pt = poe_seletor(cabecalho_comum(pt, 'pt', cv), 'pt', cv)
        open(caminho, 'w', encoding='utf-8', newline='\n').write(pt)
        for lang, idx in IDIOMAS.items():
            s, falta = traduz(pt, idx)
            faltas.update(falta)
            s = s.replace('<html lang="pt-BR">', f'<html lang="{HTMLLANG[lang]}">', 1)
            s = s.replace('content="pt_BR"', f'content="{LOCALE[lang]}"')
            s = cabecalho_comum(s, lang, cv)
            s = poe_seletor(s, lang, cv)
            s = re.sub(r'"jobTitle":"[^"]*"', '"jobTitle":"' + T['Engenheiro de software sênior'][idx] + '"', s)
            sufixo = '-' + lang.upper() + '.pdf'
            if cv:
                s = prefixa_relativos(s, '../')
                s = s.replace('href="../../"', f'href="../../{lang}/"')
                s = s.replace('href="../Anderson-Lopes-CV.pdf"', f'href="../Anderson-Lopes-CV{sufixo}"')
                s = s.replace(f'href="{SITE}/cv/"', f'href="{SITE}/cv/{lang}/"')
                destino = os.path.join(raiz, 'cv', lang, 'index.html')
            else:
                s = prefixa_relativos(s, '../')
                s = s.replace('href="../cv/Anderson-Lopes-CV.pdf"', f'href="../cv/Anderson-Lopes-CV{sufixo}"')
                s = s.replace('href="../cv/"', f'href="../cv/{lang}/"')
                s = s.replace('src="../cv/previa/pt-', f'src="../cv/previa/{lang}-')
                s = s.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{SITE}/{lang}/">')
                s = s.replace(f'<meta property="og:url" content="{SITE}/">', f'<meta property="og:url" content="{SITE}/{lang}/">')
                destino = os.path.join(raiz, lang, 'index.html')
            if cv:
                s = s.replace(f'<link rel="canonical" href="{SITE}/cv/">', f'<link rel="canonical" href="{SITE}/cv/{lang}/">')
            os.makedirs(os.path.dirname(destino), exist_ok=True)
            open(destino, 'w', encoding='utf-8', newline='\n').write(s)
            print('gerado', os.path.relpath(destino, raiz))
    if faltas:
        print('\nTextos em português sem tradução:')
        for f in sorted(faltas):
            print(' -', f)


if __name__ == '__main__':
    main()
