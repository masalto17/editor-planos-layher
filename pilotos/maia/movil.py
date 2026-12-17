"""Desde raíz, luego de beta.mjs. Playwright con Chromium y emulación táctil."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

def probar(browser,width,dest):
    errors=[]
    def abrir():
        p=browser.new_page(viewport={'width':width,'height':780},is_mobile=True,has_touch=True)
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.set_default_timeout(5000)
        p.add_init_script('window.showSaveFilePicker=undefined;window.showOpenFilePicker=undefined')
        p.goto(Path('beta-dist/index.html').resolve().as_uri())
        p.locator('.maia').wait_for()
        return p
    def tocar(t):
        page.get_by_role('button',name=t,exact=True).tap()
    def comprobar(torre=10,techo=8,retiro=0):
        for vista in ['Planta','Alzado']:
            tocar(vista)
            capa=page.locator('[data-capa="PA y techo"]')
            capa.wait_for()
            page.wait_for_timeout(300)
            refs=capa.locator('[data-ref]')
            assert refs.count()==3
            for i,altura in enumerate([torre,torre,techo]):
                item=refs.nth(i)
                assert float(item.get_attribute('data-altura'))==altura
                assert float(item.get_attribute('data-z'))==(retiro if i<2 else 0)
                assert item.locator('rect').evaluate("""r=>{
                  let a=r.getBoundingClientRect(), b=r.ownerSVGElement.getBoundingClientRect()
                  return a.width>5&&a.height>=1&&a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom
                }"""),(vista,i,item.bounding_box())
            page.screenshot(path=str(dest/f'{width}-{vista}.png'))
    def visor(n=502,pa=True):
        tocar('Ver 3D')
        page.get_by_text(f'{n} de {n} piezas',exact=False).wait_for()
        canvas=page.locator('canvas[aria-label="Vista del diseño vigente"]')
        page.wait_for_timeout(180)
        assert canvas.evaluate("""e=>{
          const d=e.getContext('2d').getImageData(0,0,e.width,e.height).data
          let total=0,pa=0,techo=0
          for(let i=0;i<d.length;i+=4)if(d[i+3]){
            total++;if(d[i]>240&&d[i+1]<190)pa++;if(d[i]<90&&d[i+1]>220)techo++
          }
          return total>30&&"""+('(pa>20&&techo>20)' if pa else 'true')+'}')
        page.screenshot(path=str(dest/f'{width}-3d-{n}-{pa}.png'))
        def imagen():return canvas.evaluate('e=>e.toDataURL()')
        inicial=imagen()
        cd=page.context.new_cdp_session(page)
        def gesto(tipo,xs):
            cd.send('Input.dispatchTouchEvent',dict(type=tipo,touchPoints=[dict(x=x,y=330,id=i) for i,x in enumerate(xs)]))
            page.wait_for_timeout(80)
        gesto('touchStart',[105]);gesto('touchMove',[188]);gesto('touchEnd',[])
        giro=imagen()
        assert giro!=inicial
        gesto('touchStart',[120,200]);gesto('touchMove',[80,260]);gesto('touchEnd',[])
        assert imagen()!=giro
        tocar('Encuadrar')
        page.wait_for_timeout(120)
        assert imagen()==inicial
        tocar('Volver al plano')
        return inicial
    def importar(path):
        tocar('Cerrar plantillas')
        tocar('Menú de herramientas');tocar('Cargar')
        with page.expect_file_chooser() as fc:tocar('Abrir archivo .json desde disco')
        fc.value.set_files(str(path))
        page.get_by_text('Ver 3D',exact=True).wait_for()
    def guardar(path):
        tocar('Menú de herramientas');tocar('Guardar')
        with page.expect_download() as d:tocar('Guardar archivo')
        d.value.save_as(path)
        return json.loads(path.read_text())
    page=abrir()
    m=page.locator('.maia')
    assert m.locator('input[inputmode=decimal]').evaluate_all('es=>es.map(e=>e.value)')==['15','10','1,50','10','8']
    m.get_by_role('checkbox').check()
    with page.expect_download() as d:tocar('JSON Layout')
    original=dest/'original.json'
    d.value.save_as(original)
    doc=json.loads(original.read_text())
    tocar('Abrir en el editor')
    comprobar()
    img=visor()
    tocar('Ocultar')
    assert not page.locator('[data-ref]').count()
    tocar('Mostrar')
    tocar('Editar PA y techo')
    page.get_by_label('Torres (m)').fill('11')
    page.get_by_label('Techo (m)').fill('9')
    page.get_by_label('Retiro de torres').select_option('2')
    tocar('Aplicar cambios')
    comprobar(11,9,5.14)
    tocar('Deshacer');comprobar()
    tocar('Rehacer');comprobar(11,9,5.14)
    cambio=visor()
    assert img!=cambio
    archivo=dest/'editado.json'
    nuevo=guardar(archivo)
    assert nuevo['version']=='2.1' and len(nuevo['piezas'])==502
    assert nuevo['maia']['conjunto']==dict(doc['maia']['conjunto'],torre=11000,techo=9000,fila=2)
    page.close()
    for path,args,esperada in [(archivo,(11,9,5.14),cambio),(original,(),img)]:
        page=abrir();importar(path);comprobar(*args)
        assert visor()==esperada
        assert page.get_by_role('button',name='Deshacer',exact=True).is_disabled()
        page.close()
    page=abrir();tocar('Solo piso')
    page.locator('.maia').get_by_role('checkbox').check()
    tocar('Abrir en el editor')
    visor(502,False)
    assert not page.locator('[data-ref]').count()
    page.close()
    simple=dest/'comun.json'
    simple.write_text(json.dumps({'nombre':'Plano','version':'2.1','piezas':[dict(next(p for p in doc['piezas'] if p['categoria']=='horizontalO'),grupo=None)]}))
    page=abrir();importar(simple);visor(1,False)
    assert not page.locator('[data-ref]').count()
    page.close()
    assert not errors,errors
    print(width,'OK · dos vistas, giro, pinza, edición, historial, JSON, Solo piso y común')

with sync_playwright() as driver,tempfile.TemporaryDirectory() as tmp:
    browser=driver.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w in (360,390):probar(browser,w,Path(os.getenv('CAPTURAS',tmp)))
    browser.close()
