-- Exercita os botões reais em janela com escala variável no teste do LÖVE.
return function(frame,focus,selected,export,world)
 local gallery=require('art.collection')
 local before=require('game.storage').encode(world)
 local function tap(x,y)
  local w,h=love.graphics.getDimensions()
  local s=math.min(w/1180,h/760)
  love.touchpressed(1,(w-1180*s)/2+x*s,(h-760*s)/2+y*s)
  frame()
 end
 local function checkExport()
  local item=assert(selected())
  local name=assert(export())
  assert(name:sub(1,#item.id)==item.id)
  local image=love.image.newImageData(name)
  local width,height=image:getDimensions()
  assert(width==512 and height==256)
  local n=0
  for y=0,height-1 do
   for x=0,width-1 do
    local _,_,_,alpha=image:getPixel(x,y)
    if alpha>.1 then
     assert(x>0 and y>0 and x<width-1 and y<height-1)
     n=n+1
    end
   end
  end
  assert(n>1000)
  image:release()
  love.filesystem.remove(name)
 end
 -- A grade mostra o comum. O botão abre a variante especial correspondente.
 tap(76+16*35,204+20*21.1)
 assert(selected()==gallery.common(21,17))
 tap(955,505)
 assert(focus.page=='pairs' and selected().kind=='especial')
 checkExport()
 tap(960,516)
 assert(selected().kind=='comum')
 checkExport()
 for i=1,16 do
  tap(100+((i-1)%4)*192.5,225+math.floor((i-1)/4)*120)
  assert(selected()==gallery.page('pairs')[i])
 end
 checkExport()
 tap(1050,568)
 assert(selected().index==1)
 tap(450,157)
 for i=1,21 do
  tap(90+((i-1)%7)*110,255+math.floor((i-1)/7)*160)
  assert(selected()==gallery.page('bodies')[i])
 end
 checkExport()
 tap(970,514)
 assert(focus.page=='grid' and focus.body==21)
 tap(239,160)
 assert(focus.page=='pairs')
 tap(85,158)
 assert(focus.page=='grid')
 assert(before==require('game.storage').encode(world))
 print('OK: 37 sprites, troca de variantes, toque, PNG e partida intacta')
end
