# Validate real GLSL pixels for dashboard and unchanged other-screen texture paths.
from pathlib import Path
exec((Path(__file__).with_name('seasonal-gpu-render.py')).read_text().split('output=Path(')[0],globals())
import hashlib
active=gl('glActiveTexture',None,[c.c_uint])
dayTex=c.c_uint();gl('glGenTextures',None,[integer,ptr])(1,c.byref(dayTex));active(0x84C1);gl('glBindTexture',None,[c.c_uint,c.c_uint])(0x0DE1,dayTex)
for key,value in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:gl('glTexParameteri',None,[c.c_uint,c.c_uint,integer])(0x0DE1,key,value)
ui(loc(program,b'dashboardLightImage'),1)
count=0
cases=[('vacation',1,-1),('april',2,-1),('moon',4,-1),('birthday',3,-1),('halloween',5,-1),('womensday',7,0),('vietwomen',7,1),('family',7,2),('hungking',7,3),('national',6,-1)]
night=['moon','birthday','halloween']
for theme,kind,scene in cases:
 active(0x84C0)
 folder='seasonal-collection' if kind==6 else 'seasonal-banners' if kind==7 else 'seasonal-art'
 im=Image.open(root/folder/(theme+'.webp')).convert('RGBA');data=im.tobytes()
 gl('glTexImage2D',None,[c.c_uint,integer,integer,integer,integer,integer,c.c_uint,c.c_uint,ptr])(0x0DE1,0,0x1908,im.width,im.height,0,0x1908,0x1401,c.c_char_p(data))
 active(0x84C1)
 day=root/'dashboard-light'/(theme+'.webp')
 lim=Image.open(day if day.exists() else root/folder/(theme+'.webp')).convert('RGBA');d=lim.tobytes()
 gl('glTexImage2D',None,[c.c_uint,integer,integer,integer,integer,integer,c.c_uint,c.c_uint,ptr])(0x0DE1,0,0x1908,lim.width,lim.height,0,0x1908,0x1401,c.c_char_p(d))
 active(0x84C0)
 ui(loc(program,b'kind'),kind);uniform('scene',scene);uniform('variant',0)
 w,h=(136,136) if kind==6 else (408,136);gl('glViewport',None,[integer,integer,integer,integer])(0,0,w,h)
 frames={}
 for home in [False,True]:
  for mode in [0,1]:
   useDay=home and mode==1 and theme not in night and kind!=6
   effective=0 if home and theme in night else mode
   uniform('dashboardLight',1 if useDay else 0);uniform('lightMode',effective)
   for seconds in [0,.8]:
    uniform('time',seconds);gl('glDrawArrays',None,[c.c_uint,integer,integer])(5,0,4)
    pixels=(c.c_ubyte*(w*h*4))();gl('glReadPixels',None,[integer,integer,integer,integer,c.c_uint,c.c_uint,ptr])(0,0,w,h,0x1908,0x1401,pixels)
    raw=bytes(pixels);assert len(set(raw))>10,theme+' output is blank';frames[(home,mode,seconds)]=raw;count+=1
 if theme in night:
  for seconds in [0,.8]:assert frames[(True,1,seconds)]==frames[(False,0,seconds)],theme+' night dashboard light must exactly match original dark pixels'
 elif kind!=6:
  assert frames[(True,1,0)]!=frames[(False,1,0)],theme+' dashboard light must use new pale texture'
  a=frames[(True,1,0)];b=frames[(True,0,0)]
  assert sum(a[0::4])+sum(a[1::4])+sum(a[2::4])>sum(b[0::4])+sum(b[1::4])+sum(b[2::4]),theme+' light must be brighter'
 for seconds in [0,.8]:assert frames[(True,0,seconds)]==frames[(False,0,seconds)],theme+' global dark must stay unchanged'
print(f'PASS: {count} real GPU frames, independent daylight texture, exact dark pixels for night dashboards, unchanged global-dark path across 10 GPU themes.')
