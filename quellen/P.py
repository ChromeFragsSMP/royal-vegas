def P(f,*r):
    t=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/src/'+f).read()
    for a,b in r:
        if t.count(a)<1: print('MISS',f,a[:70])
        t=t.replace(a,b)
    open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/src/'+f,'w').write(t)
