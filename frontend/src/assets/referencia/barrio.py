from iso import Iso
from ui2 import *

SEG_ORDER=['Noche intensa','Base alta','Bajo y estable','Día activo','Con señal solar']
def layout():
    pos={}
    for r,s in enumerate(SEG_ORDER):
        hs=sorted(X['segs'][s], key=lambda h:-HOMES[h]['ice'])
        for k,h in enumerate(hs):
            n=len(hs); y0=(9-n)*2.3/2
            pos[h]=(r*5.0, y0+k*2.3)
    return pos

def barrio(scale=17, ox=430, oy=110, interactive=True):
    g=Iso(scale,ox,oy)
    W=15.0; L=21.6
    pos=layout()
    for r,s in enumerate(SEG_ORDER):
        x=r*5.0; n=len(X['segs'][s]); y0=(9-n)*2.3/2
        g.box(x-0.6,y0-0.6,-1.2,2.8,n*2.3+0.2,0.8,None,'#7A5B43','#654A36',d=-500+r)
        g.box(x-0.6,y0-0.6,-0.4,2.8,n*2.3+0.2,0.4,'#A3D65C','#86C23A','#74AE2E',d=-490+r)
    for h,(x,y) in pos.items():
        r=HOMES[h]; hh=1.0+ (r['kwh_dia']-2)/6*2.0
        d=x+y
        band = '#7AD400' if r['ice']>=60 else '#D5A000'
        sel = '{{sel_%s}}'%h if interactive else 'none'
        g.poly([(x-0.25,y-0.25,0.02),(x+1.85,y-0.25,0.02),(x+1.85,y+1.85,0.02),(x-0.25,y+1.85,0.02)],band,d-0.5,sel,3)
        g.box(x,y,0,1.6,1.6,hh,None,'#F4F1EA','#DCD7CC',d=d)
        win='{{win_%s}}'%h if interactive else '#FFD978'
        g.poly([(x+0.45,y+1.61,hh*0.35),(x+1.15,y+1.61,hh*0.35),(x+1.15,y+1.61,hh*0.75),(x+0.45,y+1.61,hh*0.75)],win,d+0.1,'#0E2A1C',1)
        g.poly([(x+1.61,y+0.45,hh*0.35),(x+1.61,y+1.15,hh*0.35),(x+1.61,y+1.15,hh*0.75),(x+1.61,y+0.45,hh*0.75)],win,d+0.1,'#0E2A1C',1)
        ym=y+0.8; zr=hh+0.9
        g.poly([(x+1.6,y,hh),(x+1.6,y+1.6,hh),(x+1.6,ym,zr)],'#DCD7CC',d+0.2)
        g.poly([(x-0.15,y-0.15,hh-0.1),(x+1.75,y-0.15,hh-0.1),(x+1.75,ym,zr),(x-0.15,ym,zr)],'#163A28',d+0.3)
        g.poly([(x-0.15,ym,zr),(x+1.75,ym,zr),(x+1.75,y+1.75,hh-0.1),(x-0.15,y+1.75,hh-0.1)],'#1F4A33',d+0.4)
        if r['iny']>0:
            def rp(xx,t): return (xx,ym+t*(y+1.75-ym),zr+t*((hh-0.1)-zr)+0.03)
            g.poly([rp(0.1+x,0.2),rp(1.5+x,0.2),rp(1.5+x,0.8),rp(0.1+x,0.8)],'#24465A',d+0.5,'#7AD400',1)
        if r['p_mora']>=0.25:
            c = ORANGE if r['p_mora']>=0.5 else '#D5A000'
            tx,ty=g.P(x+0.8,y+0.8,zr+0.9)
            g.items.append((d+0.6,f'<circle cx="{tx:.1f}" cy="{ty:.1f}" r="6" fill="{c}" stroke="#FFFFFF" stroke-width="2"/>'))
        # click target
        if interactive:
            a=g.P(x-0.3,y-0.3,0); b=g.P(x+1.9,y-0.3,0); cc=g.P(x+1.9,y+1.9,0); dd=g.P(x-0.3,y+1.9,0); top=g.P(x+0.8,y+0.8,zr+1.2)
            pts=f'{dd[0]:.1f},{dd[1]:.1f} {cc[0]:.1f},{cc[1]:.1f} {b[0]:.1f},{b[1]:.1f} {top[0]:.1f},{top[1]:.1f} {a[0]:.1f},{a[1]:.1f}'
            g.items.append((d+0.9,f'<polygon points="{pts}" fill="transparent" onClick="{{{{pick_{h}}}}}" style="cursor:pointer"><title>{h}</title></polygon>'))
    # row labels at front-left end (y = n end)
    labels=''
    for r,s in enumerate(SEG_ORDER):
        n=len(X['segs'][s]); y0=(9-n)*2.3/2; lx,ly=g.P(r*5.0+2.2, y0+n*2.3-0.4, -1.2)
        labels+=f'<text x="{lx:.1f}" y="{ly+26:.1f}" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="15" fill="{{{{lblColor}}}}">{s}</text>' if interactive else f'<text x="{lx:.1f}" y="{ly+26:.1f}" text-anchor="middle" font-family="Figtree" font-weight="700" font-size="15" fill="#FFFFFF">{s}</text>'
    return g.svg()+labels, g

import re
def vb(s):
    nums=[tuple(map(float,p.split(','))) for p in re.findall(r'-?[0-9.]+,-?[0-9.]+', s)]
    xs=[a for a,b in nums]; ys=[b for a,b in nums]
    x0=min(xs)-90; x1=max(xs)+80; y0=min(ys)-24; y1=max(ys)+40
    return f'{x0:.0f} {y0:.0f} {x1-x0:.0f} {y1-y0:.0f}'
def barrio_svg(interactive=True, maxw='100%'):
    s,g=barrio(interactive=interactive)
    return f'<svg viewBox="{vb(s)}" role="img" aria-label="Barrio de ritmos: los 22 hogares en 3D, agrupados por segmento. La altura es el consumo diario." style="width:100%;max-width:{maxw};height:auto;display:block;margin:0 auto">{s}</svg>'

if __name__=='__main__':
    s,g=barrio(interactive=False)
    import re
    open('/tmp/b.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" width="860" height="560" viewBox="60 40 760 470"><rect x="0" y="0" width="900" height="700" fill="#0E2A1C"/>'+s+'</svg>')
