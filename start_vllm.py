#!/usr/bin/env python3
"""
Démarre vLLM sur le port 11434 en forçant la GPU physique 1 (CUDA_VISIBLE_DEVICES=1).
Crée automatiquement un projet uv avec vllm si nécessaire.

Usage:
    ./start_vllm.py --model /chemin/vers/model
"""
import argparse
import os
import re
import subprocess
import sys
import time
import platform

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

def setup_uv_project():
    """Initialise le projet uv et ajoute vllm si nécessaire"""
    pyproject_file = "pyproject.toml"
    
    # Vérifier si le projet uv existe
    if not os.path.exists(pyproject_file):
        print("Initialisation du projet uv...")
        result = subprocess.run(["uv", "init", "--no-readme", "--name", "vllm-server"])
        if result.returncode != 0:
            print("❌ Erreur lors de l'initialisation du projet uv")
            print("Assurez-vous que 'uv' est installé :  curl -LsSf https://astral.sh/uv/install.sh | sh")
            sys.exit(1)
        print("✓ Projet uv initialisé")
    
    # Vérifier si vllm est déjà dans les dépendances
    vllm_installed = False
    if os.path.exists(pyproject_file):
        with open(pyproject_file, "r") as f:
            content = f. read()
            if "vllm" in content: 
                vllm_installed = True
    
    # Ajouter vllm si nécessaire
    if not vllm_installed:
        print("Ajout de vllm au projet (cela peut prendre quelques minutes)...")
        result = subprocess. run(["uv", "add", "vllm"])
        if result.returncode != 0:
            print("❌ Erreur lors de l'ajout de vllm")
            sys.exit(1)
        print("✓ vllm ajouté avec succès")
    else:
        print("✓ vllm déjà présent dans les dépendances")
        # S'assurer que l'environnement est synchronisé
        subprocess.run(["uv", "sync"], capture_output=True)
    
    return "uv"

def main():
    parser = argparse.ArgumentParser(description="Démarrer vLLM sur le port 11434 en utilisant la GPU physique 1")
    parser.add_argument("--model", "-m", required=True, help="Chemin ou nom du modèle à charger")
    parser.add_argument("--dtype", default="auto", help="Type de données (auto, float16, bfloat16, float32)")
    parser.add_argument("--tensor-parallel-size", type=int, default=1, help="Nombre de GPUs pour le parallélisme tensoriel")
    parser.add_argument("--gpu-memory-utilization", type=float, default=0.9, help="Fraction de mémoire GPU à utiliser (0.0-1.0)")
    parser.add_argument("--max-model-len", type=int, default=None, help="Longueur max de séquence (par défaut: max du modèle)")
    args = parser.parse_args()

    model = args.model
    key = sanitize(model)
    pidfile = f"vllm_{key}.pid"
    logfile = f"vllm_{key}.log"
    port = "11434"

    # Empêcher double lancement si un PID actif existe
    if os. path.exists(pidfile):
        try:
            with open(pidfile, "r") as f:
                pid = int(f.read().strip())
            if is_running(pid):
                print(f"❌ Une instance vLLM semble déjà tourner (PID {pid}).")
                print(f"   Utilisez stop_vllm.py pour l'arrêter ou supprimez {pidfile} si obsolète.")
                sys. exit(1)
            else:
                print(f"⚠ PID file {pidfile} trouvé mais le processus {pid} n'existe plus.  Suppression du pidfile.")
                os.remove(pidfile)
        except Exception as e: 
            print(f"⚠ Impossible de lire {pidfile}: {e}. Continuer...")

    # Setup projet uv et installer vllm
    setup_uv_project()

    # Commande vLLM via uv run (SANS ESPACE dans le nom du module !)
    cmd = [
        "uv", "run", "python", "-m", "vllm.entrypoints.openai.api_server",
        "--model", model,
        "--port", port,
        "--dtype", args.dtype,
        "--tensor-parallel-size", str(args.tensor_parallel_size),
        "--gpu-memory-utilization", str(args.gpu_memory_utilization)
    ]
    
    # Ajouter max-model-len si spécifié
    if args.max_model_len is not None:
        cmd.extend(["--max-model-len", str(args.max_model_len)])

    env = os.environ.copy()
    # Force la GPU physique 1; dans le processus elle sera vue comme cuda:0
    env["CUDA_VISIBLE_DEVICES"] = "1"

    # Démarrer en arrière plan, rediriger stdout/stderr vers logfile
    print(f"\n🚀 Démarrage de vLLM")
    print(f"   Modèle   : {model}")
    print(f"   Port     : {port}")
    print(f"   GPU      : physique 1 (CUDA_VISIBLE_DEVICES=1)")
    print(f"   dtype    : {args.dtype}")
    print(f"   Tensor-parallel:  {args.tensor_parallel_size}")
    print(f"   GPU memory util: {args.gpu_memory_utilization * 100}%")
    if args.max_model_len:
        print(f"   Max model len: {args.max_model_len}")
    print(f"   Logs     : {logfile}")
    print(f"   Commande : {' '.join(cmd)}\n")
    
    with open(logfile, "ab") as out:
        proc = subprocess.Popen(cmd, stdout=out, stderr=subprocess.STDOUT, env=env, close_fds=True)

    # Écrire le pid dans le pidfile
    with open(pidfile, "w") as f:
        f.write(str(proc.pid))

    # Petite attente et vérification simple
    time. sleep(2)
    if is_running(proc.pid):
        print(f"✅ vLLM démarré avec succès (PID {proc. pid})")
        print(f"   PID enregistré dans {pidfile}")
        print(f"   API disponible sur http://localhost:{port}/v1")
    else:
        print("❌ Le processus s'est terminé immédiatement ; consultez le fichier de log pour les erreurs.")
        print(f"   Voir {logfile}")

if __name__ == "__main__":
    main()