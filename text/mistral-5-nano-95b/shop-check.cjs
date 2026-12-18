const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
// Run with Playwright and its Chromium and WebKit browsers installed.
// node shop-check.cjs all [URL]   (defaults to ./demo/index.html)
const url=process.argv[3]||pathToFileURL(__dirname+'/demo/index.html').href
async function check(browser,width,name) {
 const mobile=width<600
 const p=await browser.newPage({viewport:{width,height:mobile?844:960},isMobile:mobile,hasTouch:mobile,locale:'ko-KR'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>errors.push([r.url(),r.failure()?.errorText]))
 p.setDefaultTimeout(2800)
 const one=s=>p.locator(s).first(),click=s=>one(s).click(),visible=s=>one(s).isVisible(),txt=s=>one(s).innerText(),num=s=>txt(s).then(n=>Number(n.replace(/[^0-9]/g,''))),count=()=>num('#cartCount')
 const cards='.product-card',price='.product-price',search='#searchInput',sort='#sortSelect'
 const prices=()=>p.locator(price).allTextContents().then(a=>a.map(t=>Number(t.replace(/[^0-9]/g,''))))
 const shot=async (suffix,fullPage=false)=>p.screenshot({path:name+'-'+suffix+'.jpg',quality:83,fullPage})
 const overflow=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow')
 try{
 await p.goto(url)
 await p.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode()))})
 await shot('store',true);await overflow()
 assert.equal(await p.locator(cards).count(),8);assert.equal(await p.locator('img').count(),9)
 const pos=await p.locator(cards).evaluateAll(ns=>ns.map(n=>n.offsetTop));assert.equal(pos.filter(y=>y===pos[0]).length,mobile?2:4)
 await click('.hero a');await p.waitForTimeout(600)
 assert(await p.evaluate(()=>window.scrollY>0))
 await one(search).fill('몬스테라');assert.equal(await p.locator(cards).count(),1)
 await one(search).fill('없는상품');assert.equal(await p.locator(cards).count(),0);assert(await visible('#searchEmpty'))
 await one(search).fill('')
 await click('[data-category="키트"]');assert.equal(await p.locator(cards).count(),1)
 await click('[data-category="전체"]')
 const initial=await prices();assert.equal(initial.length,8)
 for(const [index,sign] of [[1,1],[2,-1]]){await one(sort).selectOption({index});assert.deepEqual(await prices(),[...initial].sort((a,b)=>sign*(a-b)))}
 await one(sort).selectOption({index:0})
 console.log(name,'catalog OK')
 await click('.product-open');await shot('detail');await click('[data-detail-add]')
 assert.equal(await count(),1)
 if(await visible('#detailOverlay'))await click('[data-close="detail"]')
 if(await visible('#cartOverlay'))await click('[data-close="cart"]')
 await p.locator('[data-add]').nth(1).click()
 await p.reload();assert.equal(await count(),2);await click('#cartOpen')
 assert.equal(await num('.total-row strong'),initial[0]+initial[1])
 await click('[data-cart-action="increase"]');assert.equal(await count(),3);assert.equal(await num('.total-row strong'),initial[0]*2+initial[1])
 await click('[data-cart-action="decrease"]');assert.equal(await count(),2);await shot('cart')
 await click('[data-cart-action="remove"]');assert.equal(await count(),1);assert.equal(await num('.total-row strong'),initial[1])
 console.log(name,'cart OK')
 await click('#orderButton');await shot('order');assert.equal(await num('#orderContent strong'),initial[1]);await click('[data-close="order"]');assert.equal(await count(),1)
 await click('#orderButton');await click('#confirmOrder');assert.match(await txt('#orderContent'),/완료/);assert.equal(await count(),0)
 await click('[data-close="products"]');assert(!(await visible('#cartOverlay')));assert(!(await visible('#orderOverlay')));await p.reload();assert.equal(await count(),0);await click('#cartOpen');assert(await visible('.cart-empty'))
 await click('[data-close="cart"]')
 for(let i=0;i<8;i++){await p.locator('[data-add]').nth(i).click();if(await visible('#cartOverlay'))await click('[data-close="cart"]')}
 await click('#cartOpen');assert.equal(await num('.total-row strong'),initial.reduce((x,y)=>x+y,0));await shot('full-cart');await click('#orderButton');await click('#confirmOrder');await overflow()
 assert.deepEqual(errors,[]);console.log(name,'checkout, long cart, no JS or image errors OK')
 }catch(e){console.log(name,'FAILED',e.message,e.stack.split('\n').slice(-3),errors);await shot('failure');process.exitCode=1}finally{await p.close()}
}
;(async()=>{const c=await chromium.launch();try{await check(c,1360,'desktop');await check(c,390,'mobile')}finally{await c.close()}
 if(process.argv[2]==='all'){const w=await webkit.launch(process.env.WEBKIT_BIN?{executablePath:process.env.WEBKIT_BIN}:{});try{await check(w,375,'webkit')}finally{await w.close()}}})()
