-- Validate sprite metadata, mesh UVs and catalog scaling without an OpenGL context.
local function read(path)
 local f=assert(io.open(path,'rb'))
 local raw=f:read('*a')
 f:close()
 return raw
end
local g={}
love={graphics=g,filesystem={read=read,getInfo=function(path)
 local f=io.open(path,'rb')
 if f then f:close();return true end
end}}
local root='assets/fish/matrix/atlas_aqua'
local meta=require('game.json').decode(read(root..'.json'))
local function bounds(b,w,h)
 assert(b[1]>=4 and b[2]>=4 and b[3]<=w-4 and b[4]<=h-4)
 assert(b[3]-b[1]>=80 and b[4]-b[2]>=20)
end
for row=1,21 do
 for col=1,21 do bounds(meta.bounds[row][col],192,128) end
end
for i=1,7 do bounds(meta.magic_bounds[i],576,288) end
local function noop() end
function g.newImage(path)
 assert(path==root..'.png')
 local raw=read(path)
 local w,h=string.unpack('>I4I4',raw,17)
 assert(w==4032 and h==2976 and raw:byte(26)==6)
 return {getWidth=function()return w end,getHeight=function()return h end,setFilter=noop}
end
for _,k in ipairs({'push','pop','rotate','translate','setColor','draw'})do g[k]=noop end
local width,height
function g.scale(x,y)
 assert(width*math.abs(x)<34 and height*math.abs(y)<21)
end
function g.newQuad(x,y,w,h,aw,ah)
 assert(x>=0 and y>=0 and x+w<=aw and y+h<=ah)
 return {}
end
function g.newMesh(vertices)
 for _,v in ipairs(vertices)do
  assert(v[3]>=0 and v[3]<=1 and v[4]>=0 and v[4]<=1)
 end
 return {setVertices=noop,setTexture=noop}
end
local M=require('art.matrix')
assert(M.isAqua())
local seen={}
for row=1,21 do
 for col=1,21 do
  local s=require('art.catalog').get(row,col,1,1)
  local id,rare=M.getIndex(s)
  assert(not seen[id])
  seen[id]=true
  local b=rare and meta.magic_bounds[id-441] or meta.bounds[row][col]
  width,height=b[3]-b[1],b[4]-b[2]
  assert(M.drawStatic(s,0,0,.33,1,0))
  assert(M.draw(s,0,0,.33,-1,1))
 end
end
for i=442,448 do assert(seen[i]) end
print('OK Aqua: 448 bounds, 441 catalog entries, 7 rare substitutions')
