import math
C=math.cos(math.radians(30)); S=math.sin(math.radians(30))
class Iso:
    def __init__(s,scale,ox,oy):
        s.k=scale; s.ox=ox; s.oy=oy; s.items=[]
    def P(s,x,y,z):
        return (s.ox+(x-y)*C*s.k, s.oy+(x+y)*S*s.k-z*s.k)
    def poly(s,pts,fill,depth,stroke=None,sw=0):
        sp=' '.join(f'{a:.1f},{b:.1f}' for a,b in (s.P(*p) for p in pts))
        st=f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else ''
        s.items.append((depth,f'<polygon points="{sp}" fill="{fill}"{st}/>'))
    def line(s,a,b,col,w,depth):
        A=s.P(*a);B=s.P(*b)
        s.items.append((depth,f'<line x1="{A[0]:.1f}" y1="{A[1]:.1f}" x2="{B[0]:.1f}" y2="{B[1]:.1f}" stroke="{col}" stroke-width="{w}"/>'))
    def box(s,x0,y0,z0,dx,dy,dz,top,left,right,d=None):
        x1,y1,z1=x0+dx,y0+dy,z0+dz
        d=d if d is not None else (x0+x1)/2+(y0+y1)/2+(z0+z1)/2
        s.poly([(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)],left,d)
        s.poly([(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],right,d)
        if top: s.poly([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],top,d+0.01)
    def svg(s):
        return ''.join(t for d,t in sorted(s.items,key=lambda i:i[0]))

def house(scale=30, ox=300, oy=60, win='{{win}}', sol='{{sol}}', solline='{{solLine}}', base='{{baseDot}}', solar=True):
    g=Iso(scale,ox,oy)
    D=-100
    g.box(0,0,-1.6,10,10,1.0,None,'#7A5B43','#654A36',d=D)
    g.box(0,0,-0.6,10,10,0.6,'#A3D65C','#86C23A','#74AE2E',d=D+1)
    # soil strata lines
    for z in (-1.0,-1.3):
        g.line((0,10,z),(10,10,z),'#5E4532',1,D+0.5); g.line((10,0,z),(10,10,z),'#4F3A2B',1,D+0.5)
    g.poly([(3.9,7.5,0.01),(4.9,7.5,0.01),(4.9,10,0.01),(3.9,10,0.01)],'#E7E2D4',D+2)
    g.box(1.6,7.5,0,5.9,0.9,0.15,'#ECE8DE','#D9D3C4','#CBC4B3',d=D+3)
    x0,y0,x1,y1,h=2,3,7.2,7.5,3.0
    g.box(x0,y0,0,x1-x0,y1-y0,h,None,'#F4F1EA','#DCD7CC',d=20)
    def fwin(xa,xb,za,zb):
        g.poly([(xa,y1+0.01,za),(xb,y1+0.01,za),(xb,y1+0.01,zb),(xa,y1+0.01,zb)],win,21,'#0E2A1C',1.5)
    def rwin(ya,yb,za,zb):
        g.poly([(x1+0.01,ya,za),(x1+0.01,yb,za),(x1+0.01,yb,zb),(x1+0.01,ya,zb)],win,21,'#0E2A1C',1.5)
    fwin(2.5,3.6,1.1,2.3); fwin(5.4,6.7,1.1,2.3)
    g.poly([(3.9,y1+0.01,0.15),(4.9,y1+0.01,0.15),(4.9,y1+0.01,2.2),(3.9,y1+0.01,2.2)],'#0E2A1C',21)
    rwin(3.6,4.9,1.1,2.3); rwin(5.6,6.9,1.1,2.3)
    g.box(x1,6.95,0.9,0.18,0.45,0.6,'#3B4A42','#26332C','#1C2721',d=22)
    g.poly([(x1+0.19,7.05,1.2),(x1+0.19,7.3,1.2),(x1+0.19,7.3,1.4),(x1+0.19,7.05,1.4)],base,22.5)
    ym=(y0+y1)/2; zr=h+2.0; o=0.35
    g.poly([(x1,y0,h),(x1,y1,h),(x1,ym,zr)],'#DCD7CC',23)
    g.poly([(x0-o,y0-o,h-0.25),(x1+o,y0-o,h-0.25),(x1+o,ym,zr),(x0-o,ym,zr)],'#163A28',24)
    g.poly([(x0-o,ym,zr),(x1+o,ym,zr),(x1+o,y1+o,h-0.25),(x0-o,y1+o,h-0.25)],'#1F4A33',25)
    g.poly([(x0-o,y1+o,h-0.25),(x1+o,y1+o,h-0.25),(x1+o,y1+o,h-0.45),(x0-o,y1+o,h-0.45)],'#0E2A1C',25.1)
    g.poly([(x1+o,ym,zr),(x1+o,y1+o,h-0.25),(x1+o,y1+o,h-0.45),(x1+o,ym,zr-0.2)],'#0E2A1C',25.1)
    def rp(x,t):
        return (x,ym+t*(y1+o-ym),zr+t*((h-0.25)-zr)+0.04)
    for xa,xb in (((2.3,3.9),(4.1,5.7)) if solar else ()):
        g.poly([rp(xa,0.18),rp(xb,0.18),rp(xb,0.78),rp(xa,0.78)],sol,26,solline,1.5)
        g.line(rp(xa,0.48),rp(xb,0.48),solline,1,26.1)
        for xm in ((xa*2+xb)/3,(xa+xb*2)/3):
            g.line(rp(xm,0.18),rp(xm,0.78),solline,1,26.1)
    def tree(cx,cy,sz,d):
        g.box(cx-0.12,cy-0.12,0,0.24,0.24,0.8*sz,None,'#6B4F3A','#5A4231',d=d)
        for z0,r,hh,cols in ((0.6*sz,0.9*sz,1.4*sz,('#3FA568','#2E8A52')),(1.5*sz,0.65*sz,1.2*sz,('#4DB873','#36985B'))):
            ap=(cx,cy,z0+hh)
            g.poly([(cx-r,cy+r,z0),(cx+r,cy+r,z0),ap],cols[0],d+0.1)
            g.poly([(cx+r,cy-r,z0),(cx+r,cy+r,z0),ap],cols[1],d+0.1)
    tree(1.0,1.2,1.0,5); tree(8.6,2.0,1.2,12); tree(8.8,8.6,0.8,40); tree(0.9,8.9,0.7,38)
    g.box(7.7,5.3,0,1.0,1.0,0.5,'#8CCB4A','#6FB035','#5E9A2C',d=30)
    return g.svg()

def bounds(scale=30,ox=300,oy=60):
    g=Iso(scale,ox,oy)
    pts=[g.P(x,y,z) for x in (0,10) for y in (0,10) for z in (-1.6,7)]
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
    return min(xs),max(xs),min(ys),max(ys)

if __name__=='__main__':
    print(len(house()), bounds())
