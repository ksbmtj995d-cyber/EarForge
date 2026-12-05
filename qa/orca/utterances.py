"""Recover lexical content of the actual strings/SSML messages dispatched by Orca."""
import html,re,unicodedata
def normal(x):
 return ' '.join(re.findall(r'[a-z0-9]+',''.join(c for c in unicodedata.normalize('NFKD',x.casefold()) if not unicodedata.combining(c))))
def lines(source):
 result=[];prefix="SPEECH DISPATCHER: Speaking '"
 for line in source.splitlines():
  if prefix not in line:continue
  payload=line.split(prefix,1)[1]
  if payload.endswith("' as string"):value=payload[:-len("' as string")]
  elif payload.lstrip().startswith('<speak>') and '</speak>' in payload:value=html.unescape(re.sub(r'<[^>]+>','',payload[:payload.index('</speak>')]))
  else:continue
  if value and (not result or value!=result[-1]):result.append(value)
 return result
def matches(expected,utterances):
 wish=normal(expected);tokens=wish.split();n=0
 for line in utterances:
  txt=normal(line)
  if wish in txt:return True
  words=txt.split()
  if words and tokens[n:n+len(words)]==words:n+=len(words)
  elif words and words==tokens[:len(words)]:n=len(words)
  if n==len(tokens):return True
 return False
