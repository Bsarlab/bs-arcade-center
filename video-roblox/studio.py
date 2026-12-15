# python3 studio.py sortie.rbxlx [serie ...] : lieu Roblox Studio prêt à filmer (acteurs.lua, film.lua et les décors de decors/<serie>/*.b64)
import sys,glob,os
from xml.sax.saxutils import escape
D=os.path.dirname(os.path.abspath(__file__)); n=0
def item(c,p,enf=''):
    global n; n+=1; return f'<Item class="{c}" referent="R{n}"><Properties>{p}</Properties>{enf}</Item>'
nom=lambda s:f'<string name="Name">{escape(s)}</string>'
def module(f):
    s=open(f'{D}/{f}.lua').read()+f'\nreturn {f.capitalize() if f=="film" else "Acteur"}\n'; assert ']]>' not in s
    return item('ModuleScript',nom(f)+f'<ProtectedString name="Source"><![CDATA[{s}]]></ProtectedString>')
dec=''.join(item('StringValue',nom(f'{s}_{os.path.basename(f)[:-4]}')+f'<string name="Value">{open(f).read().strip()}</string>') for s in sys.argv[2:] for f in sorted(glob.glob(f'{D}/decors/{s}/*.b64')))
sol=item('SpawnLocation',nom('SpawnLocation')+'<bool name="Anchored">true</bool><Vector3 name="size"><X>40</X><Y>1</Y><Z>40</Z></Vector3>')
open(sys.argv[1],'w').write('<roblox version="4">'+item('Workspace',nom('Workspace'),sol)+item('ReplicatedStorage',nom('ReplicatedStorage'),module('acteurs')+module('film')+item('Folder',nom('decors'),dec))+'</roblox>')
print(sys.argv[1],os.path.getsize(sys.argv[1]),'octets')
