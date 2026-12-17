#!/usr/bin/env python3
"""Original Landau V5 ‘after the black hole’ film (L5-01).
Python 3, NumPy, Pillow, FFmpeg/libvpx, a system Noto Sans CJK. Scene art is
deterministic and procedural without external images. Optional --plates uses
authorized project plates: the first two are original concept art. The
third may be the JWST NIRCam ‘Pillars of Creation’ image; use --jwst for
on-screen credit when providing it. See README.md for the full credit.
No online font, texture or reference asset is needed during rendering.
"""
from __future__ import annotations
import argparse, math, shutil, subprocess
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops,ImageOps

W,H,FPS,DURATION=1280,720,24,15
START,A_ARRIVES,B_ARRIVES=48,144,240
BEACONS=np.array([[0.,0.,0.],[1.,0.,0.],[2.,0.,0.]])
INK=(5,14,24); TEXT=(238,247,251); DIM=(154,188,205)
AQUA=(123,242,221); GOLD=(255,209,150); WAIT=(123,162,180)
MESH=(35,69,82)

@lru_cache(None)
def ft(size,bold=False):
    p=Path('/usr/share/fonts/opentype/noto')/('NotoSansCJK-Bold.ttc' if bold else 'NotoSansCJK-Regular.ttc')
    if p.is_file(): return ImageFont.truetype(str(p),size,index=2)
    a=subprocess.run(['fc-match','-f','%{file}','sans:lang=zh-cn'],capture_output=True,text=True,check=True)
    return ImageFont.truetype(a.stdout.strip(),size)

def caption(d,p,s,size,color=TEXT,bold=False,anchor='mm'):
    d.text(p,s,font=ft(size,bold),fill=color,anchor=anchor)

def eased(lo,hi,t):
    x=max(0,min(1,(t-lo)/(hi-lo)))
    return x*x*(3-2*x)

def values(frame):
    return max(0,(frame-START)/96), frame>=START, frame>=A_ARRIVES, frame>=B_ARRIVES

def paper(bg, seed):
    d=ImageDraw.Draw(bg)
    rng=np.random.default_rng(seed)
    for k in range(250):
        x,y=rng.integers([0,0],[W,580])
        l=int(12+rng.beta(1.3,3.)*110)
        if k%27==0:
            d.line((x-3,y,x+3,y),fill=(l+7,l+10,l+19),width=1)
            d.line((x,y-2,x,y+2),fill=(l+4,l+9,l+15),width=1)
        d.point((x,y),fill=(l+24,l+29,l+39))
    return bg

PW,PH=704,396
Y,X=np.mgrid[:PH,:PW]
def soft_noise(seed):
    gen=np.random.default_rng(seed)
    field=np.zeros((PH,PW))
    for size,a in [(5,1),(11,.48),(23,.28),(49,.17),(96,.08),(176,.045)]:
        low=Image.fromarray(np.float32(gen.normal(0,1,(size,int(size*1.78)))))
        field+=a*np.asarray(low.resize((PW,PH),Image.Resampling.BICUBIC))
    return field

def to_plate(chs,seed):
    im=Image.fromarray(np.uint8(np.clip(np.stack(chs,axis=-1),0,255))).resize((W,H),Image.Resampling.BICUBIC)
    sky=paper(Image.new('RGB',(W,H)),seed)
    return ImageChops.screen(im,sky)

def black_hole():
    f=soft_noise(19);g=soft_noise(142)
    x=X-500;y=Y-125
    xp=.96*x-.28*y;yp=.28*x+.96*y
    r=np.sqrt((xp*.98)**2+(yp*1.05)**2)
    edge=np.exp(-((r-92+.8*f)/2.0)**2)
    band=np.exp(-np.abs(r-94)/7.)
    face=(r>=90)
    sheet=np.exp(-np.abs(yp-12+4*f)/3.9)
    disk=sheet*np.exp(-np.abs(xp)/166)*((np.abs(xp)>86)|(yp>13))
    crown=.16+.82*np.clip(.53+xp/155+.1*g,0,1)
    fire=(edge*.86+band*.25)*crown+disk*(.73+.41*g)
    nearGlow=np.exp(-(np.hypot(xp,yp)/118)**2)
    dust=np.clip(.39*f+.47,0,1)*np.exp(-(yp/114)**2)
    oc=np.where(face,1.,.06)
    return to_plate([oc*(3+26*dust+82*nearGlow)+244*fire,
                     oc*(7+18*dust+35*nearGlow)+143*fire,
                     oc*(15+28*dust+20*nearGlow)+63*fire],11)

def neutron():
    f=soft_noise(708);g=soft_noise(94)
    x=X-497;y=Y-125
    r=np.hypot(x,y)
    u=.82*x+.57*y;v=-.57*x+.82*y
    gl=np.exp(-(r/92)**2)
    beam=np.exp(-np.abs(u-1.4*f)/(4+.055*np.abs(v)))*np.exp(-np.abs(v)/122)
    inner=np.exp(-(r/13.)**2)
    rings=(np.exp(-np.abs(r-26)/3.5)*.55+np.exp(-np.abs(r-46)/6)*.24)*np.clip(.55+g*.18,0,1)
    bubble=np.clip(.42+.47*f,0,1)*np.exp(-((y+7-0.25*x)/93)**2)
    i=.38*beam+1.24*inner+.53*rings
    return to_plate([3+14*bubble+17*gl+230*i,
                    8+21*bubble+45*gl+249*i,
                    18+45*bubble+65*gl+255*i],21)

def pillars():
    f=soft_noise(928);detail=soft_noise(611);fog=soft_noise(390)
    # Three tapered, irregular molecular-cloud silhouettes rising against an emission nebula.
    depths=[]
    for x0,y0,xf,w in [(367,57,.42,53),(473,103,.36,36),(559,133,.30,23)]:
        q=np.maximum(0,Y-y0)
        spine=x0+xf*q+9*np.sin(q/43)+9*f
        width=w*(.32+.68*np.minimum(1,q/183))+4.5*detail
        pen=np.minimum(width-np.abs(X-spine), (Y-y0)*.77+12*f)
        depths.append(pen)
    depth=np.maximum.reduce(depths)
    mask=np.clip(depth/12+.35,0,1)
    rim=np.exp(-np.abs(depth-1)/5.2)
    ripple=np.clip(.3+.50*detail+.14*fog,0,1)
    back=np.exp(-(((X-478)/270)**2+((Y-130)/183)**2))
    neb=(.60+.4*np.clip(fog,-1,1))*back
    light=neb*(1-.87*mask)+mask*(.09+.23*ripple)
    return to_plate([5+135*light+93*rim*back*(.8+.4*ripple),
                     8+75*light+52*rim*back*(.8+.4*ripple),
                     20+79*neb*(1-mask)+21*mask*(.35+ripple)+26*rim*back],118)

def scene_sources(folder):
    if not folder:
        return black_hole(),neutron(),pillars()
    folder=Path(folder)
    sets=[('black-hole.webp','black-hole-desktop.webp','horizon.webp','black-hole.png'),
          ('neutron-star.webp','neutron.webp','neutron.png'),
          ('pillars.webp','pillars-desktop.webp','pillars-original.png')]
    out=[]
    for j,names in enumerate(sets):
        f=next((folder/n for n in names if (folder/n).is_file()),None)
        if f is None:raise SystemExit(f'Missing --plates source(s) in {folder}: {names}')
        with Image.open(f) as raw:
            # Wide crop of the vertical NIRCam original without squashing the towers.
            if j<2:
                top=ImageOps.fit(raw.convert('RGB'),(W,458),Image.Resampling.LANCZOS,
                                 centering=(.50,.56))
                plate=Image.new('RGB',(W,H),(4,9,16))
                plate.paste(top,(0,0))
                out.append(plate)
            else:
                out.append(ImageOps.fit(raw.convert('RGB'),(W,H),Image.Resampling.LANCZOS,
                           centering=(.50,.28) if raw.height>raw.width else (.50,.50)))
    return tuple(out)

SHADE=Image.new('RGBA',(W,H))
SD=ImageDraw.Draw(SHADE)
for yy in range(H):
    low=eased(278,497,yy)
    high=.45*(1-eased(7,225,yy))
    SD.line((0,yy,W,yy),fill=(3,10,19,int(255*max(high,.95*low))),width=1)

def crop_at(base,z,cx,cy):
    w,h=W/z,H/z
    x=max(0,min(W-w,cx-w/2)); y=max(0,min(H-h,cy-h/2))
    return base.transform((W,H),Image.Transform.EXTENT,(x,y,x+w,y+h),Image.Resampling.BILINEAR)

def scenery(bp,s):
    black=crop_at(bp[0],1.02+.48*eased(0,4.15,s),W*(.56+.1*eased(0,4.15,s)),H*.42)
    if s<3.30:return black
    star=crop_at(bp[1],1.31-.265*eased(3.8,8.1,s),W*(.67-.14*eased(4.3,8.,s)),H*.43)
    if s<4.20:return Image.blend(black,star,eased(3.30,4.20,s))
    if s<7.35:return star
    pillars=crop_at(bp[2],1.19+.10*eased(7.35,15.,s),W*(.61-.11*eased(7.35,15,s)),H*.49)
    if s<8.25:return Image.blend(star,pillars,eased(7.35,8.25,s))
    return pillars

theta=np.linspace(0.,math.tau,61)
def wire(center,r,plane):
    q=np.zeros((len(theta),3))
    q[:,plane[0]]=r*np.cos(theta);q[:,plane[1]]=r*np.sin(theta)
    return q+center

def project(s):
    # Same view volume is used in every shot. Only observation camera rotates.
    yaw=math.radians(-122+44*eased(1.4,12.3,s));pitch=math.radians(20-.65*eased(7,12,s))
    origin=np.array([1.,0.,0.])
    delta=6*np.array([math.cos(yaw)*math.cos(pitch),math.sin(yaw)*math.cos(pitch),math.sin(pitch)])
    pos=origin+delta; f=-delta/np.linalg.norm(delta)
    r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f)
    def p(points):
        off=np.asarray(points)-pos
        z=np.maximum(.7,off@f)
        return list(zip(640+1490*(off@r)/z,500-1130*(off@u)/z))
    return p

def frame(i,bp,jwst=False):
    s=i/FPS
    t,emit,a,b=values(i)
    scene=Image.alpha_composite(scenery(bp,s).convert('RGBA'),SHADE).convert('RGB')
    lab=Image.new('RGB',(W,230),(4,14,23));w=ImageDraw.Draw(lab)
    p=project(s)
    def floor(points):
        return [(x,y-392) for x,y in p(points)]
    for lr in [-.6,-.3,0,.3,.6]:
        w.line(floor([[-.25,lr,-.18],[2.85,lr,-.18]]),fill=MESH,width=1)
    for ix in np.arange(-.2,2.901,.20):
        w.line(floor([[ix,-.6,-.18],[ix,.6,-.18]]),fill=MESH,width=1)
    w.line(floor([[0,0,0],[2,0,0]]),fill=(93,149,160),width=2)
    if emit and t>0:
        # Cross-sections of one 3D vacuum wavefront. Clipped to the separate lab.
        for axes,color in [((0,1),(74,177,195)),((1,2),(50,119,158)),((0,2),(60,142,169))]:
            w.line(floor(wire(BEACONS[0],t,axes)),fill=color,width=2)
        x,y=floor([[t,0,0]])[0]
        w.ellipse((x-3,y-3,x+3,y+3),fill=(188,255,251))
    for j,(x,y) in enumerate(floor(BEACONS)):
        st=(emit,a,b)[j]; k=GOLD if j==0 else AQUA if st else WAIT
        rr=13 if j==0 else 11
        w.ellipse((x-rr,y-rr,x+rr,y+rr),outline=k,width=2)
        w.ellipse((x-4,y-4,x+4,y+4),fill=k if st else INK,outline=k,width=1)
        done=(START,A_ARRIVES,B_ARRIVES)[j]
        if 0<=i-done<16:
            q=16+1.2*(i-done)
            w.ellipse((x-q,y-q,x+q,y+q),outline=tuple(int(c*(.85-(i-done)*.035)) for c in k),width=1)
        tx=(367,640,913)[j]
        w.line((x,y+15,x,y+24,tx,159),fill=(82,139,152),width=1)
        caption(w,(tx,178),('源 · 0','A · 1 光秒','B · 2 光秒')[j],26,TEXT,True)
        caption(w,(tx,211),('发射 · 0.00 秒','收到 · 1.00 秒','收到 · 2.00 秒')[j] if st else
                ('等待发射' if j==0 else '等待收光'),23,k if st else DIM,True)
    scene.paste(lab,(0,392))
    d=ImageDraw.Draw(scene)
    chapter=('吸积盘','中子星','创生之柱')[0 if s<3.75 else 1 if s<7.8 else 2]
    main=('向黑暗靠近','一道光，何时被看见？','相同的光速，不同的抵达')[0 if s<3.75 else 1 if s<7.8 else 2]
    caption(d,(71,70),'LANDAU  V   /   OBSERVATORY',19,(159,218,226),False,'lm')
    caption(d,(71,124),main,49,TEXT,True,'lm')
    caption(d,(71,174),chapter+(' · Webb 近红外影像' if jwst and s>=7.8 else ' · 深空概念背景'),23,(242,210,174),False,'lm')
    if jwst and s>=7.8:
        d.rounded_rectangle((875,303,1224,339),radius=6,fill=(7,13,21))
        caption(d,(1207,321),'JWST · NASA, ESA, CSA, STScI',18,(224,236,244),False,'rm')
    d.line((0,354,W,354),fill=(61,121,133),width=1)
    d.rectangle((0,355,W,393),fill=(6,20,28))
    caption(d,(73,373),'独立观测模型  /  真空、静止源与探测点',22,DIM,True,'lm')
    caption(d,(1201,373),f'模型时间  {t:0.2f} s',25,AQUA,True,'rm')
    d.rectangle((0,622,W,H),fill=(4,12,19))
    if b:
        bottom='距离翻倍，单程收光时间也翻倍   ·   Δt = d / c'
    elif a:
        bottom='A 已收光。再等 1 秒的模型时间，才到 B。'
    elif emit:
        bottom='波前向外走。换镜头不改变探测点的实际距离。'
    else:
        bottom='先判一判：哪座探测站会先收到？'
    caption(d,(640,655),bottom,29,TEXT,True)
    caption(d,(640,693),'背景不参与传播计算；设备图标大小为示意。',19,DIM)
    return scene

VTT="""WEBVTT

00:00:00.000 --> 00:00:02.000
吸积盘、中子星、创生之柱是独立的概念背景。
下方是真空传播模型，A、B 分别距源 1、2 光秒。

00:00:02.000 --> 00:00:06.000
模型时间 0 秒：源发出光，波前向外传播。
相机移动和背景转换不改变物理距离。

00:00:06.000 --> 00:00:10.000
模型时间 1 秒：A 首次收光；B 还在等待。
这里显示的是单程到达，不含回波。

00:00:10.000 --> 00:00:15.000
模型时间 2 秒：B 首次收光。
距离翻倍，真空中单程传播时间也翻倍。
"""

def main():
    ag=argparse.ArgumentParser()
    ag.add_argument('--out',type=Path,default=Path(__file__).parent)
    ag.add_argument('--plates',type=Path)
    ag.add_argument('--jwst',action='store_true',help='credit JWST NIRCam when your third plate is the official image')
    ag.add_argument('--verify-stills',type=Path)
    ag.add_argument('--stills-only',action='store_true')
    args=ag.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    if args.jwst and not args.plates: raise SystemExit('--jwst requires an authorized matching third plate')
    bp=scene_sources(args.plates)
    assert values(START)==(0.,True,False,False)
    assert values(A_ARRIVES)==(1.,True,True,False) and values(A_ARRIVES-1)[2:]==(False,False)
    assert values(B_ARRIVES)==(2.,True,True,True) and values(B_ARRIVES-1)[2:]==(True,False)
    (args.out/'retarded-light.vtt').write_text(VTT.replace('吸积盘、中子星、创生之柱是独立的概念背景。','吸积盘、中子星概念图与韦布创生之柱影像均只作背景。') if args.jwst else VTT,encoding='utf8')
    frame(18,bp,args.jwst).save(args.out/'retarded-light-poster.webp',quality=82,method=6)
    if args.verify_stills:
        args.verify_stills.mkdir(parents=True,exist_ok=True)
        for i in [18,48,96,143,144,192,239,240,334]:
            frame(i,bp,args.jwst).save(args.verify_stills/f'film-{i:03d}.webp',quality=85)
    if args.stills_only:return
    if not shutil.which('ffmpeg'):raise SystemExit('ffmpeg with libvpx is required')
    dest=args.out/'retarded-light.webm'
    command=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}',
            '-r',str(FPS),'-i','pipe:0','-an','-c:v','libvpx-vp9','-deadline','good','-cpu-used','5','-row-mt','1',
            '-threads','4','-pix_fmt','yuv420p','-b:v','650k','-crf','30','-g','72','-metadata',
            'title=LANDAU V L5-01 — through deep time','-f','webm',str(dest)]
    with subprocess.Popen(command,stdin=subprocess.PIPE) as ff:
        for i in range(FPS*DURATION):ff.stdin.write(frame(i,bp,args.jwst).tobytes())
        ff.stdin.close()
        if ff.wait():raise SystemExit('ffmpeg encoding failed')
    print(dest, dest.stat().st_size, 'bytes; film/model time checks:',START/24,A_ARRIVES/24,B_ARRIVES/24)
if __name__=='__main__':main()
