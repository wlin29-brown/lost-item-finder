"""Explicit one-time download to .cache; runtime is offline by default."""
import os
import sys
from pathlib import Path
os.environ['MATCH_OFFLINE']='0'
os.environ.pop('HF_HUB_OFFLINE',None)
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'backend/python'))
from embedding_worker import Encoder
Encoder()
print('OpenCLIP is cached. Runtime can now run offline.')
