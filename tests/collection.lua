-- Consulta do catálogo sem depender de LÖVE, GPU ou dados de uma partida.
local function read(path)
 local f=assert(io.open(path,'rb'))
 local s=f:read('*a');f:close()
 return s
end
local g={}
love={graphics=g,filesystem={read=read}}
function g.newImage(path)
 local raw=read(path)
 local w,h=string.unpack('>I4I4',raw,17)
 assert(raw:byte(26)==6)
 return {getWidth=function()return w end,getHeight=function()return h end,setFilter=function()end}
end
function g.newQuad(x,y,w,h,aw,ah)
 assert(x>=0 and y>=0 and x+w<=aw and y+h<=ah)
 return {x,y,w,h}
end
local Gallery=require('art.collection')
local Play=require('game.play')
local pages=assert(Gallery.page('pairs'))
local bodies=assert(Gallery.page('bodies'))
assert(#pages==16 and #bodies==21)
local count=0
for body=1,21 do
 assert(bodies[body].body==body and bodies[body].kind=='original')
 for fin=1,21 do
  local normal=Gallery.common(body,fin)
  if normal then
   count=count+1
   local rare=normal.partner
   assert(rare.partner==normal and normal.kind=='comum' and rare.kind=='especial')
   assert(rare.body==body and rare.fin==fin and normal.body==body and normal.fin==fin)
   assert(Gallery.scale(normal,31,18)>0)
  end
 end
end
assert(count==7)
for _,rare in ipairs(Play.MAGIC) do
 assert(Gallery.common(rare.body,rare.fin).partner.name==rare.name)
end
for _,i in ipairs({8,16}) do
 local item=pages[i]
 assert(item.kind=='extra' and item.name and not item.body and not item.fin and not item.partner)
end
local previous=love.filesystem.read
love.filesystem.read=function()return nil end
package.loaded['art.collection']=nil
assert(not require('art.collection').common(21,17))
love.filesystem.read=previous
print('OK: sete pares, dois extras, 21 originais e fallback')
