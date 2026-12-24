import sys,json,subprocess
for line in sys.stdin:
    line=line.strip()
    if not line: continue
    name,url=line.split(' ',1); url=json.loads('"'+url+'"')
    subprocess.run(['curl','-fsSL','-o',f'/tmp/nb/raw/{name}.glb',url],check=True); print(name)
