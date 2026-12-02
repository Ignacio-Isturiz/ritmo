# ---------- author signature: the household's own 24 h rhythm as flowing lines ----------
def _smooth(pts):
    d=f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(len(pts)-1):
        p0=pts[max(i-1,0)]; p1=pts[i]; p2=pts[i+1]; p3=pts[min(i+2,len(pts)-1)]
        c1=(p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2=(p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d+=f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return d
def wave_svg(prof, w=400, h=120, color='#FFFFFF', opacity=0.5, n=4, sw=1.3, extra=''):
    mx=max(prof); out=''
    for k in range(n):
        sc=0.55+0.18*k; shift=k*0.6
        pts=[]
        for i in range(len(prof)+1):
            v=prof[i % len(prof)]
            x=i/len(prof)*w
            y=h-8-(v/mx)*(h-20)*sc - k*3
            pts.append((x,y))
        out+=f'<path d="{_smooth(pts)}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-opacity="{opacity*(1-0.18*k):.2f}" transform="translate({-shift*w/24:.1f} 0)"/>'
    return f'<svg viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true" style="display:block;width:100%;height:{h}px;{extra}">{out}</svg>'

