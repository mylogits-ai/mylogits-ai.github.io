"""Generate outlined marks from Fontsource and the unmodified source SVGs."""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.varLib.instancer import instantiateVariableFont
from pathlib import Path
from hashlib import sha256
import re
out=Path('public/brand')
font=TTFont('public/fonts/space-grotesk.woff2')
for compact,file,digest in [(False,'logo.svg','f4933a2f9dd6f2b4efc96cb5a5aef915517ecc417d00ac279158724c6b5b14a9'),(True,'logo_min.svg','08af8fdd26a34e73d92d79b029cc43eba4bbf79bab006d0d5c8c9c9937367d48')]:
 src=Path(file).read_text()
 assert sha256(src.encode()).hexdigest()==digest
 for theme,ink,muted,accent,signal in [('light','#16191D','#5B626B','#2557D6','#D97706'),('dark','#E8EAED','#949BA4','#6B9BFF','#F59E0B')]:
  svg=src[:src.index('<style>')]+src[src.index('<g id='):src.index('</g>')+4]
  for name,color in [('bar',ink),('bar-peak',accent),('signal',signal)]:
   svg=svg.replace(f'class="ml-{name}"',f'fill="{color}"')
  svg=svg.replace('class="ml-bracket"',f'fill="none" stroke="{ink}" stroke-width="4"')
  if not compact:
   x=112
   for word,weight,color in [('My',500,muted),('Logits',700,ink)]:
    face=instantiateVariableFont(font,{'wght':weight})
    glyphs=face.getGlyphSet()
    scale=48/face['head'].unitsPerEm
    for char in word:
     glyph=glyphs[face.getBestCmap()[ord(char)]]
     pen=SVGPathPen(glyphs);glyph.draw(pen)
     svg+=f'<path fill="{color}" transform="translate({x} 64) scale({scale} {-scale})" d="{pen.getCommands()}"/>'
     x+=glyph.width*scale-1.44
   print(theme,x)
  (out/(('mark' if compact else 'logo')+'-'+theme+'.svg')).write_text(svg+'</svg>')
