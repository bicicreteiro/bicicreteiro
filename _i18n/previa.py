"""Gera as imagens das páginas do CV (cv/previa/<idioma>-<n>.webp) a partir dos PDFs, para o visualizador do site.

Uso: python _i18n/previa.py   (rodar na raiz do repositório, depois de gerar os PDFs)
Precisa de pypdfium2 e Pillow.
"""
import os
import pypdfium2 as pdfium

PDFS = {'pt': 'cv/Anderson-Lopes-CV.pdf', 'en': 'cv/Anderson-Lopes-CV-EN.pdf', 'es': 'cv/Anderson-Lopes-CV-ES.pdf'}
os.makedirs('cv/previa', exist_ok=True)
for lang, arq in PDFS.items():
    doc = pdfium.PdfDocument(arq)
    for i in range(len(doc)):
        pagina = doc[i]
        escala = 1400 / pagina.get_width()
        img = pagina.render(scale=escala).to_pil().convert('RGB')
        destino = f'cv/previa/{lang}-{i + 1}.webp'
        img.save(destino, quality=82, method=6)
        print(destino, img.size, os.path.getsize(destino) // 1024, 'KB')
