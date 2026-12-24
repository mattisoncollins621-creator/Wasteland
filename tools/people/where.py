"""Where everything is: the pictures, the shapes made from them, what was worked out about both, and where the game's files go."""
import os, sys, json, subprocess
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=os.path.dirname(os.path.dirname(HERE.rstrip('/')))+'/'
PICS=ROOT+'art/jonah-and-wren/'; SHAPES=PICS+'shapes/'; DATA=HERE+'data/'; WORK=os.environ.get('PEOPLE_WORK','/tmp/people').rstrip('/')+'/'; os.makedirs(WORK,exist_ok=True)
LIB=WORK+'rast.so'
if not os.path.exists(LIB) or os.path.getmtime(LIB)<os.path.getmtime(HERE+'rast.c'): subprocess.run(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',LIB,HERE+'rast.c','-lm'],check=True)
