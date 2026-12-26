#!/usr/bin/env python3
"""RIVA / The register. Deterministic 60 fps launch-film renderer.
Run with Python + Pillow + fonttools + FFmpeg. Use --proof for a small rough cut.
The original product artwork, desktop sample screens and type are loaded locally.
"""
import argparse
import math
import os
import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FPS = 60
PAPER = '#F7F7F3'
INK = '#10131A'
NAVY = '#101C2C'
STEEL = '#71879B'
SLATE = '#607D94'

# Timed beats in seconds. Each shot starts from the material in the preceding one.
EDIT = [
    (0, 4, 'Every business leaves a record.', 'records'),
    (4, 8, 'A sale. A cost. A payment.', 'scatter'),
    (8, 12, 'Data alone cannot tell the whole story.', 'fracture'),
    (12, 17, 'Bring the pieces into alignment.', 'register'),
    (17, 21, 'RIVA', 'instrument'),
    (21, 25, 'Financial Intelligence OS', 'instrument'),
    (25, 30, 'See the whole business.', 'overview'),
    (30, 34, 'Follow every movement.', 'transactions'),
    (34, 38, 'Understand money in and out.', 'income-expenses'),
    (38, 42, 'Know where your money sits.', 'accounts'),
    (42, 47, 'Read the patterns behind spending.', 'reports'),
    (47, 52, 'Ask your business a question.', 'assistant'),
    (52, 56, 'Grounded in your financial records.', 'ledger'),
    (56, 61, 'Beyond Accounting. Into Intelligence.', 'return'),
    (61, 66, 'SEE BEYOND THE NUMBERS.', 'signature'),
]


def smooth(x):
    x = max(0, min(1, x))
    return x*x*(3-2*x)


def lerp(a, b, x):
    return a+(b-a)*x


class Film:
    def __init__(self, width, font_path):
        self.width = width
        self.height = round(width*9/16)
        self.s = width/1920
        self.font_path = font_path
        self.paper = Image.new('RGB', (self.width, self.height), PAPER)
        self.navy = Image.new('RGB', (self.width, self.height), NAVY)
        self.instrument = Image.open(ROOT/'frontend/public/instrument.webp').convert('RGBA')
        self.mark = Image.open(ROOT/'frontend/public/instrument-logo.webp').convert('RGBA')
        self.logo = Image.open(ROOT/'RIVA-Brand-Assets/06-Raster-Exports/Primary-Logo/Dark/riva-logo-dark-2400.png').convert('RGBA')
        self.logo = self.logo.crop(self.logo.getbbox())
        self.frame_folder = Path(os.environ.get("RIVA_INSTRUMENT_FRAMES", "/tmp/riva-instrument-frames"))
        self.record_labels = ['INVOICE', 'CASH RECEIPT', 'OPERATING COST', 'JOURNAL ENTRY', 'BANK DEPOSIT', 'LEDGER LINE']
        self.record_values = ['$12,400', '$8,600', '$2,800', '$12,400', '$8,600', '$2,800']

    def px(self, n): return round(n*self.s)

    @lru_cache(maxsize=32)
    def font(self, size):
        return ImageFont.truetype(str(self.font_path), self.px(size))

    def text(self, draw, xy, words, size, color, anchor='mm'):
        draw.text(tuple(self.px(v) for v in xy), words, font=self.font(size), fill=color, anchor=anchor)

    def line(self, draw, coords, color, width=1):
        draw.line(tuple(self.px(v) for v in coords), fill=color, width=max(1,self.px(width)))

    def box(self, draw, coords, fill, outline=None, radius=0):
        draw.rounded_rectangle(tuple(self.px(v) for v in coords), radius=self.px(radius), fill=fill, outline=outline, width=max(1,self.px(1)))

    def paste(self, base, layer, center, width, angle=0):
        w = max(1,self.px(width))
        image = layer.resize((w,round(w*layer.height/layer.width)), Image.Resampling.BILINEAR)
        if angle: image = image.rotate(angle, resample=Image.Resampling.BILINEAR, expand=True)
        xy = (self.px(center[0])-image.width//2, self.px(center[1])-image.height//2)
        base.paste(image,xy,image if image.mode=='RGBA' else None)

    @lru_cache(maxsize=20)
    def screen(self, route):
        return Image.open(HERE/'captures'/f'desktop-{route}.png').convert('RGB')

    def title(self, im, words, t, dark=False, y=116, size=68):
        p=smooth(t/.42)
        self.text(ImageDraw.Draw(im),(960,y+18*(1-p)),words,size,PAPER if dark else INK)

    def record(self, draw, n, x, y, width, solid=True):
        self.box(draw,(x,y,x+width,y+100),PAPER if solid else NAVY,STEEL,8)
        self.text(draw,(x+22,y+26),self.record_labels[n%6],17,SLATE if solid else STEEL,'lm')
        self.text(draw,(x+22,y+68),self.record_values[n%6],31,INK if solid else PAPER,'lm')
        self.line(draw,(x+width-52,y+25,x+width-22,y+25),STEEL,2)

    def graphic_records(self, mode, words, t, length):
        dark=mode in ('fracture','register')
        im=(self.navy if dark else self.paper).copy()
        d=ImageDraw.Draw(im)
        self.title(im,words,t,dark,123,65)
        for i in range(6):
            sx=105+(i%3)*615; sy=300+(i//3)*240
            offset=math.sin(i*2.7+t*.85)*95
            entry=smooth((t+.18-i*.055)/.7)
            if mode=='records':
                x=sx+lerp(210,0,entry); y=sy+offset*.32
            elif mode=='scatter':
                x=sx+offset; y=sy+math.cos(i*2+t)*105
            elif mode=='fracture':
                x=sx+offset; y=sy+math.sin(i*1.7+t*.65)*86
                self.line(d,(x+245,y+50,960,900),STEEL)
            else:
                align=smooth((t-.05-i*.11)/2.3)
                x=lerp(sx+offset,570,align); y=lerp(sy,230+i*109,align)
                self.line(d,(x+470,y+50,1440,y+50),STEEL,1)
            self.record(d,i,x,y,470,not dark)
        self.text(d,(960,1008),'RIVA  /  THE FINANCIAL REGISTER',20,STEEL)
        return im

    def physical(self, mode, words, t, length):
        im=self.navy.copy()
        d=ImageDraw.Draw(im)
        self.title(im,words,t,True,120,72)
        p=smooth(t/1.1)
        for k in range(8):
            r=250+k*48
            self.line(d,(960-r,540,960+r,540), '#26384B',1)
            self.line(d,(960,540-r,960,540+r),'#26384B',1)
        name = 'intro' if mode=='instrument' else 'return'
        frame = round((t + (4 if words=='Financial Intelligence OS' else 0))*60)
        pose = self.frame_folder/f'{name}-{frame:04d}.png'
        shape = Image.open(pose).convert('RGBA') if pose.exists() else (self.instrument if mode=='instrument' else self.mark)
        self.paste(im,shape,(960,570),lerp(750,850,p))
        self.text(d,(960,1010),'RIVA  /  FINANCIAL INTELLIGENCE OS',19,STEEL)
        return im

    def product(self, mode, words, t, length):
        im=self.navy.copy()
        d=ImageDraw.Draw(im)
        self.title(im,words,t,True,102,58)
        # The sample-data banner is retained in the captures; the editorial label
        # identifies the staged context even where a zoom excludes that banner.
        self.text(d,(960,1005),'RIVA DESKTOP  /  SAMPLE DATA',22,STEEL)
        p=smooth(t/.65)
        if mode=='income-expenses':
            route='income' if t<length/2 else 'expenses'
            phase=t%(length/2)
            p=smooth(phase/.36)
        else: route=mode
        panel=self.screen(route)
        # Initial wide contextual view, then an editorial crop of the active content.
        # The crop is a photograph of the actual staged screen, never redrawn UI.
        crops={
            'overview':(95,240,1425,790), 'transactions':(205,80,1320,690),
            'accounts':(205,70,1380,780), 'reports':(220,200,1300,870),
            'income':(210,80,1320,400), 'expenses':(210,80,1320,490),
            'assistant':(390,190,1260,690),
        }
        if mode!='income-expenses' and t>length*.48:
            panel=panel.crop(crops[route])
            crop_progress=smooth((t-length*.48)/.45)
            w=min(1580,700*panel.width/panel.height)
            self.paste(im,panel,(960,565),w*lerp(.96,1,crop_progress))
        else:
            w=lerp(1150,1230,p)
            self.paste(im,panel,(960,568),w)
        return im

    def ledger(self, words, t, length):
        im=self.paper.copy(); d=ImageDraw.Draw(im)
        self.title(im,words,t,False,125,64)
        self.text(d,(960,253),'DOUBLE-ENTRY ACCOUNTING',24,SLATE)
        for i, label in enumerate(['Account','Debit','Credit']):
            self.text(d,(420+i*540,347),label,27,SLATE)
        for i,(label,debit,credit) in enumerate([('Cash','$8,600','—'),('Accounts receivable','—','$8,600')]):
            y=440+i*155
            p=smooth((t-i*.45)/.65)
            self.line(d,(220,y-48,1700,y-48),STEEL)
            self.text(d,(420,y+20*(1-p)),label,35,INK)
            self.text(d,(960,y+20*(1-p)),debit,51,INK)
            self.text(d,(1500,y+20*(1-p)),credit,51,INK)
        self.line(d,(220,720,1700,720),INK,2)
        balance=smooth((t-1.6)/.7)
        self.line(d,(220,720,220+1480*balance,720),SLATE,3)
        if t>1.6: self.text(d,(960,840),'One event. Two balanced entries.',45,INK)
        self.text(d,(960,1005),'ILLUSTRATIVE ACCOUNTING EXAMPLE',20,SLATE)
        return im

    def signature(self, words, t):
        im=self.navy.copy(); d=ImageDraw.Draw(im)
        p=smooth(t/.7)
        self.paste(im,self.logo,(960,436), lerp(540,600,p))
        self.text(d,(960,650),words,50,PAPER)
        self.text(d,(960,730),'Your business. Understood.',32,STEEL)
        return im

    def frame(self, time):
        start,end,words,mode=next(shot for shot in EDIT if shot[0]<=time<shot[1])
        t=time-start; length=end-start
        if mode in ('records','scatter','fracture','register'): return self.graphic_records(mode,words,t,length)
        if mode in ('instrument','return'): return self.physical(mode,words,t,length)
        if mode=='ledger': return self.ledger(words,t,length)
        if mode=='signature': return self.signature(words,t)
        return self.product(mode,words,t,length)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--proof',action='store_true')
    parser.add_argument('--start',type=float,default=0)
    parser.add_argument('--end',type=float,default=66)
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    width=960 if args.proof else 1920
    fps=30 if args.proof else FPS
    args.output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        font=TTFont(ROOT/'frontend/public/fonts/landing/Geist-Variable.woff2'); font.flavor=None
        fontpath=Path(temp)/'Geist.ttf'; font.save(fontpath)
        film=Film(width,fontpath)
        command=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{width}x{film.height}','-r',str(fps),'-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','19' if not args.proof else '24','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(args.output)]
        with subprocess.Popen(command,stdin=subprocess.PIPE) as encoder:
            for i in range(round(args.start*fps),round(args.end*fps)):
                encoder.stdin.write(film.frame(i/fps).tobytes())
                if i%(fps*4)==0: print('Frame',i,flush=True)
            encoder.stdin.close()
            if encoder.wait(): raise SystemExit('FFmpeg encode failed')

if __name__=='__main__': main()
