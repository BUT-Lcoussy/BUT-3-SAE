#!/usr/bin/env python3
"""
Arrête l'instance vLLM démarrée par start_vllm.py pour un modèle donné. 

Usage:
    ./stop_vllm.py --model /chemin/vers/model
"""
import argparse
import os
import re
import signal
import sys
import time

def sanitize(name: str) -> str:
    """Nettoie le nom pour créer un nom de fichier valide sans espaces"""
    # Remplacer les caractères spéciaux par des underscores
    cleaned = re.sub(r'[^0-9A-Za-z._-]', '_', name)
    # Supprimer les underscores multiples consécutifs
    cleaned = re.sub(r'_+', '_', cleaned)
    # Supprimer les underscores au début et à la fin
    cleaned = cleaned.strip('_')
    return cleaned

def is_running(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:  
        return False
    except PermissionError: 
        return True
    return True

def main():
    parser = argparse. ArgumentParser(description="Arrêter vLLM démarré par start_vllm. py")
    parser.add_argument("--model", "-m", required=True, help="Le même nom/chemin de modèle utilisé pour démarrer")
    parser.add_argument("--timeout", "-t", type=int, default=10, help="Délai d'attente (s) après SIGTERM avant SIGKILL")
    args = parser.parse_args()

    model = args.model
    key = sanitize(model)
    pidfile = f"vllm_{key}.pid"

    if not os.path.exists(pidfile):
        print(f"❌ Aucun pidfile trouvé ({pidfile}).")
        print("   Soit le serveur n'a pas été démarré par start_vllm.py, soit le pidfile a été supprimé.")
        sys.exit(1)

    try:
        with open(pidfile, "r") as f:
            pid = int(f.read().strip())
    except Exception as e:  
        print(f"❌ Impossible de lire le pidfile {pidfile}: {e}")
        sys.exit(1)

    if not is_running(pid):
        print(f"⚠ Processus {pid} non trouvé.  Suppression du pidfile {pidfile}.")
        try:
            os.remove(pidfile)
        except OSError:  
            pass
        sys. exit(0)

    print(f"🛑 Arrêt de vLLM (PID {pid})...")
    print(f"   Envoi de SIGTERM...")
    try:
        os.kill(pid, signal.SIGTERM)
    except PermissionError:
        print("❌ Permission refusée pour envoyer SIGTERM.")
        print("   Exécutez le script avec un compte ayant les droits nécessaires.")
        sys.exit(1)
    except ProcessLookupError:
        print("⚠ Processus introuvable.  Suppression du pidfile.")
        try:
            os.remove(pidfile)
        except OSError: 
            pass
        sys.exit(0)

    # Attendre que le processus meure
    timeout = args.timeout
    waited = 0
    interval = 0.5
    while waited < timeout:  
        if not is_running(pid):
            print("✅ Processus arrêté proprement.")
            break
        time.sleep(interval)
        waited += interval
    else:  
        print(f"⚠ Processus toujours vivant après {timeout}s ; envoi de SIGKILL...")
        try:
            os.kill(pid, signal.SIGKILL)
            print("✅ Processus tué (SIGKILL).")
        except Exception as e:
            print(f"❌ Échec SIGKILL: {e}")
            sys.exit(1)

    # Nettoyage du pidfile
    try:
        if os.path.exists(pidfile):
            os.remove(pidfile)
            print(f"✅ Pidfile {pidfile} supprimé.")
    except OSError as e:
        print(f"⚠ Impossible de supprimer {pidfile}: {e}")

    print("✅ Arrêt effectué.")

if __name__ == "__main__":  
    main()