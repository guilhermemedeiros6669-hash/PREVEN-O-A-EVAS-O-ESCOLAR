"""
run_ngrok.py
Inicializador público via ngrok para o sistema Streamlit de combate à evasão.
Substitui o acesso restrito a localhost por uma URL HTTPS pública compartilhável.
"""

import os
import subprocess
import sys
import time
from pyngrok import conf, ngrok


def iniciar_com_ngrok():
    porta = int(os.environ.get("PORT", 8501))
    token = os.environ.get("NGROK_AUTHTOKEN", "").strip()

    if not token:
        print(
            "ERRO: Variável NGROK_AUTHTOKEN não definida.\n"
            "1. Crie uma conta gratuita em https://dashboard.ngrok.com/\n"
            "2. Copie seu Authtoken e execute no terminal antes de rodar este script:\n"
            "   - Windows (PowerShell): $env:NGROK_AUTHTOKEN='SEU_TOKEN'\n"
            "   - Linux/Mac/Colab:      export NGROK_AUTHTOKEN='SEU_TOKEN'"
        )
        sys.exit(1)

    conf.get_default().auth_token = token

    # Encerra túneis anteriores caso existam na sessão
    for tunel_ativo in ngrok.get_tunnels():
        ngrok.disconnect(tunel_ativo.public_url)

    # Sobe o servidor Streamlit em segundo plano aceitando conexões externas
    caminho_app = os.path.join(os.path.dirname(os.path.abspath(__file__)), "app.py")
    comando_streamlit = [
        sys.executable,
        "-m",
        "streamlit",
        "run",
        caminho_app,
        "--server.port",
        str(porta),
        "--server.address",
        "0.0.0.0",
        "--server.headless",
        "true",
        "--server.enableCORS",
        "false",
        "--server.enableXsrfProtection",
        "false",
    ]

    processo = subprocess.Popen(comando_streamlit)
    time.sleep(3)

    tunel = ngrok.connect(addr=porta, proto="http")
    print("=" * 72)
    print("SISTEMA PUBLICADO COM SUCESSO VIA NGROK")
    print(f"URL PÚBLICA: {tunel.public_url}")
    print("Compartilhe esta URL com o professor ou equipe pedagógica.")
    print("Pressione Ctrl+C no terminal para encerrar o servidor e o túnel.")
    print("=" * 72)

    try:
        processo.wait()
    except KeyboardInterrupt:
        print("\nEncerrando túnel ngrok e servidor Streamlit...")
        ngrok.disconnect(tunel.public_url)
        ngrok.kill()
        processo.terminate()


if __name__ == "__main__":
    iniciar_com_ngrok()
