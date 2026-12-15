# python3 studio.py sortie.rbxlx [serie ...] [plans.lua] : lieu Roblox Studio prêt à filmer (acteurs.lua, vivant.lua, film.lua et les décors de decors/<serie>/*.b64)
import sys,glob,os
from xml.sax.saxutils import escape
D=os.path.dirname(os.path.abspath(__file__)); n=0
def item(c,p,enf=''):
    global n; n+=1; return f'<Item class="{c}" referent="R{n}"><Properties>{p}</Properties>{enf}</Item>'
nom=lambda s:f'<string name="Name">{escape(s)}</string>'
def module(f):
    s=open(f'{D}/{f}.lua').read()+('' if f in ('formes','paysage') else f'\nreturn {dict(film="Film",acteurs="Acteur",vivant="Vivant")[f]}\n'); assert ']]>' not in s
    return item('ModuleScript',nom(f)+f'<ProtectedString name="Source"><![CDATA[{s}]]></ProtectedString>')
dec=''.join(item('StringValue',nom(f'{s}_{os.path.basename(f)[:-4]}')+f'<string name="Value">{open(f).read().strip()}</string>') for s in sys.argv[2:] if not s.endswith('.lua') for f in sorted(glob.glob(f'{D}/decors/{s}/*.b64')))
plans=''.join(item('ModuleScript',nom(os.path.basename(a)[:-4])+f'<ProtectedString name="Source"><![CDATA[{open(a).read()}]]></ProtectedString>') for a in sys.argv[2:] if a.endswith('.lua')) # module « plans » : return function(F) ... end
sol=item('SpawnLocation',nom('SpawnLocation')+'<bool name="Anchored">true</bool><Vector3 name="size"><X>40</X><Y>1</Y><Z>40</Z></Vector3>')
open(sys.argv[1],'w').write('<roblox version="4">'+item('Workspace',nom('Workspace'),sol)+item('ReplicatedStorage',nom('ReplicatedStorage'),module('formes')+module('paysage')+module('acteurs')+module('vivant')+module('film')+plans+item('Folder',nom('decors'),dec))+item('Lighting',nom('Lighting')+'<token name="Technology">4</token><bool name="GlobalShadows">true</bool>')+'</roblox>')
print(sys.argv[1],os.path.getsize(sys.argv[1]),'octets')
