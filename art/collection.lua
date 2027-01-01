-- Galeria visual. A consulta não cria peixes nem registra descobertas.
local json=require('game.json')
local g=love.graphics
local M={}
local pages={
 pairs={file='atlas_complementar',count=16},
 bodies={file='corpos_originais',count=21}
}
local extraNames={
 ['08_extra_koi_branca_vermelha']='Koi branca e vermelha',
 ['16_extra_peixe_dourado_tricolor']='Dourado tricolor'
}
local function pairKey(body,fin) return (body-1)*21+fin end

local function load(page)
 local path='assets/fish/matrix/'..page.file
 local data=json.decode(assert(love.filesystem.read(path..'.json')))
 assert(#data.sprites==page.count)
 local image=g.newImage(path..'.png',{mipmaps=false})
 local aw,ah=image:getWidth(),image:getHeight()
 assert(aw==data.size[1] and ah==data.size[2])
 image:setFilter('linear','linear')
 local common,special={},{}
 for i,item in ipairs(data.sprites) do
  local f,b=item.frame,item.bounds
  local x,y,w,h=f[1],f[2],f[3],f[4]
  assert(x>=0 and y>=0 and x+w<=aw and y+h<=ah)
  assert(b[1]>=0 and b[2]>=0 and b[1]<b[3] and b[2]<b[4] and b[3]<=w and b[4]<=h)
  item.image=image
  item.quad=g.newQuad(x,y,w,h,aw,ah)
  item.index=i
  if item.kind=='extra' then item.name=assert(extraNames[item.id])
  elseif item.fin then
   local lookup=item.kind=='comum' and common or special
   lookup[pairKey(item.body,item.fin)]=item
  end
 end
 for key,normal in pairs(common) do
  local rare=assert(special[key])
  normal.partner=rare
  rare.partner=normal
 end
 page.common=common
 return data.sprites
end

function M.page(name)
 local page=pages[name]
 if not page then return nil end
 if not page.attempted then
  page.attempted=true
  local ok,result=pcall(load,page)
  if ok then page.items=result
  else print('Folha indisponível: '..page.file..' '..tostring(result)) end
 end
 return page.items
end
function M.common(body,fin)
 if M.page('pairs') then return pages.pairs.common[pairKey(body,fin)] end
end
function M.scale(item,width,height)
 local b=item.bounds
 return math.min(width/(b[3]-b[1]),height/(b[4]-b[2]))
end
function M.thumbnail(item,x,y,width,height)
 local s=M.scale(item,width,height)
 g.setColor(1,1,1,1)
 g.draw(item.image,item.quad,x,y,0,s,s,item.frame[3]/2,item.frame[4]/2)
end
return M
