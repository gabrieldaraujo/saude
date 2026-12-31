"""Rodar antes de cada publicação: marca a versão nova do programa da planilha e da tela."""
import hashlib, re
s = open('servidor.js').read()
corpo = s.split('\n', 1)[1]
assert corpo.rstrip().endswith('// fim')
fs = re.findall(r'^function (\w+)', corpo, re.M)
assert len(fs) == len(set(fs)), 'função repetida em servidor.js'
v = hashlib.sha256(corpo.encode()).hexdigest()[:12]
open('servidor.js', 'w').write('// servidor ' + v + '\n' + corpo)
m = open('modo.js').read()
open('modo.js', 'w').write(re.sub(r"SERVIDOR='\w+'", "SERVIDOR='" + v + "'", m))
w = open('sw.js').read()
open('sw.js', 'w').write(re.sub(r'saude-(\d+)', lambda x: 'saude-' + str(int(x[1]) + 1), w, count=1))
print(v, re.search(r'saude-\d+', open('sw.js').read())[0])
